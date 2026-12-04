import JSZip from 'jszip';

import { getDatabase } from '@/db/database';
import {
  buildCustomersCsv,
  buildPaymentsCsv,
  buildProductsCsv,
  buildSiteEntriesCsv,
  buildSitesCsv,
  buildTransactionsCsv,
} from '@/services/exportService';
import {
  readBillAttachmentBytes,
  restoreBillAttachmentFile,
  shareOrDownloadFile,
} from '@/services/fileSharing';
import {
  getReservedIds,
  getUserSnapshot,
  insertPreviewWithinDb,
} from '@/services/importService';
import {
  CsvImportPreview,
  ExistingLedgerSnapshot,
  previewCsvImport,
  ReservedIdSets,
} from '@/services/importValidation';
import { BackupManifest, UserProfile } from '@/types/khatabook';
import { generateId } from '@/utils/crypto';
import { computeSummaryTotals } from '@/utils/ledgerAnalytics';

export interface BundledAttachmentInput {
  zipPath: string;
  bytes: Uint8Array;
}

export interface PreviewAttachmentEntry {
  bytes: Uint8Array;
  name: string;
  mimeType: string;
}

export interface BackupPreviewResult {
  manifest: BackupManifest;
  customers: CsvImportPreview;
  sites: CsvImportPreview;
  transactions: CsvImportPreview;
  siteEntries: CsvImportPreview;
  payments: CsvImportPreview;
  products: CsvImportPreview;
  attachments: Record<string, PreviewAttachmentEntry>;
  totalToImport: number;
  totalSkippedDuplicates: number;
  totalErrors: number;
}

export interface RestoreBackupResult {
  imported: {
    customers: number;
    sites: number;
    transactions: number;
    siteEntries: number;
    payments: number;
    products: number;
  };
  skippedDuplicates: number;
  errorCount: number;
}

function slugifyName(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'business'
  );
}

function makeEmptyPreview(
  entityType: CsvImportPreview['entityType']
): CsvImportPreview {
  return {
    entityType,
    totalRows: 0,
    validCount: 0,
    duplicateCount: 0,
    errorCount: 0,
    autoCreateParties: [],
    partiesToInsert: [],
    transactionsToInsert: [],
    paymentsToInsert: [],
    productsToInsert: [],
    sitesToInsert: [],
    siteEntriesToInsert: [],
    partyIdRemap: {},
    siteIdRemap: {},
    transactionIdRemap: {},
    errors: [],
    sampleLabels: [],
  };
}

function isSafeAttachmentZipPath(path: string): boolean {
  return (
    path.startsWith('attachments/') &&
    !path.includes('..') &&
    path.length > 'attachments/'.length
  );
}

export async function createBackupZipBytes(
  user: UserProfile,
  snapshot: ExistingLedgerSnapshot,
  attachmentsByUri: Record<string, BundledAttachmentInput> = {}
): Promise<{ filename: string; bytes: Uint8Array; manifest: BackupManifest }> {
  const sites = snapshot.sites ?? [];
  const siteEntries = snapshot.siteEntries ?? [];
  const { balanceByParty } = computeSummaryTotals(
    snapshot.parties,
    snapshot.transactions
  );

  const attachmentPathsByUri: Record<string, string> = {};
  const uniqueZipPaths = new Set<string>();
  const zip = new JSZip();

  for (const [uri, entry] of Object.entries(attachmentsByUri)) {
    if (entry.zipPath && isSafeAttachmentZipPath(entry.zipPath)) {
      attachmentPathsByUri[uri] = entry.zipPath;
      if (!uniqueZipPaths.has(entry.zipPath)) {
        uniqueZipPaths.add(entry.zipPath);
        zip.file(entry.zipPath, entry.bytes);
      }
    }
  }

  const manifest: BackupManifest = {
    app: 'MyKhata',
    version: 2,
    exportedAt: new Date().toISOString(),
    businessName: user.businessName,
    ownerName: user.name,
    counts: {
      customers: snapshot.parties.length,
      sites: sites.length,
      transactions: snapshot.transactions.length,
      siteEntries: siteEntries.length,
      payments: snapshot.payments.length,
      products: snapshot.products.length,
      attachments: uniqueZipPaths.size,
    },
  };

  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file(
    'customers.csv',
    buildCustomersCsv(snapshot.parties, balanceByParty)
  );
  zip.file('sites.csv', buildSitesCsv(sites, snapshot.parties));
  zip.file(
    'transactions.csv',
    buildTransactionsCsv(
      snapshot.transactions,
      snapshot.parties,
      sites,
      attachmentPathsByUri
    )
  );
  zip.file(
    'site_entries.csv',
    buildSiteEntriesCsv(
      siteEntries,
      sites,
      snapshot.parties,
      attachmentPathsByUri
    )
  );
  zip.file('payments.csv', buildPaymentsCsv(snapshot.payments));
  zip.file('products.csv', buildProductsCsv(snapshot.products));

  const bytes = await zip.generateAsync({
    type: 'uint8array',
    compression: 'DEFLATE',
  });

  const stamp = new Date().toISOString().slice(0, 10);
  const filename = `mykhata-backup-${slugifyName(user.businessName)}-${stamp}.zip`;

  return { filename, bytes, manifest };
}

export async function exportCompleteBackup(
  user: UserProfile
): Promise<{ filename: string; uri: string; manifest: BackupManifest }> {
  const snapshot = await getUserSnapshot(user.id);
  const attachmentsByUri: Record<string, BundledAttachmentInput> = {};

  const attachmentSources: { uri: string; name: string }[] = [];
  for (const tx of snapshot.transactions) {
    if (tx.billUri) {
      attachmentSources.push({
        uri: tx.billUri,
        name: tx.billName || 'bill',
      });
    }
  }
  for (const entry of snapshot.siteEntries ?? []) {
    if (entry.billUri) {
      attachmentSources.push({
        uri: entry.billUri,
        name: entry.billName || 'bill',
      });
    }
  }

  let attIndex = 0;
  for (const src of attachmentSources) {
    if (attachmentsByUri[src.uri]) continue;
    const bytes = await readBillAttachmentBytes(src.uri);
    if (!bytes || bytes.length === 0) continue;
    attIndex += 1;
    const safeName =
      src.name.replace(/[^a-zA-Z0-9._-]/g, '_') || `bill-${attIndex}`;
    attachmentsByUri[src.uri] = {
      zipPath: `attachments/${attIndex}-${safeName}`,
      bytes,
    };
  }

  const { filename, bytes, manifest } = await createBackupZipBytes(
    user,
    snapshot,
    attachmentsByUri
  );

  const uri = await shareOrDownloadFile({
    filename,
    content: bytes,
    mimeType: 'application/zip',
    uti: 'public.zip-archive',
  });

  return { filename, uri, manifest };
}

export async function parseAndValidateBackupZip(params: {
  zipBytes: Uint8Array;
  existing: ExistingLedgerSnapshot;
  idGenerator: () => string;
  reservedIds?: ReservedIdSets;
}): Promise<BackupPreviewResult> {
  const { zipBytes, existing, idGenerator, reservedIds } = params;

  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(zipBytes);
  } catch {
    throw new Error('Invalid or corrupted ZIP backup file.');
  }

  const manifestEntry = zip.file('manifest.json');
  if (!manifestEntry) {
    throw new Error('Invalid backup: manifest.json is missing.');
  }

  let manifest: BackupManifest;
  try {
    manifest = JSON.parse(await manifestEntry.async('string')) as BackupManifest;
  } catch {
    throw new Error('Invalid backup: manifest.json is corrupted.');
  }

  if (manifest.app !== 'MyKhata' || typeof manifest.version !== 'number') {
    throw new Error('This ZIP file is not a valid MyKhata backup.');
  }

  const customersFile = zip.file('customers.csv');
  const transactionsFile = zip.file('transactions.csv');
  const paymentsFile = zip.file('payments.csv');
  const productsFile = zip.file('products.csv');
  const sitesFile = zip.file('sites.csv');
  const siteEntriesFile = zip.file('site_entries.csv');

  if (!customersFile || !transactionsFile || !paymentsFile || !productsFile) {
    throw new Error(
      'Incomplete backup: expected customers.csv, transactions.csv, payments.csv, and products.csv.'
    );
  }

  const [
    customersCsv,
    transactionsCsv,
    paymentsCsv,
    productsCsv,
    sitesCsv,
    siteEntriesCsv,
  ] = await Promise.all([
    customersFile.async('string'),
    transactionsFile.async('string'),
    paymentsFile.async('string'),
    productsFile.async('string'),
    sitesFile ? sitesFile.async('string') : Promise.resolve(''),
    siteEntriesFile ? siteEntriesFile.async('string') : Promise.resolve(''),
  ]);

  const customersPreview = previewCsvImport({
    csvText: customersCsv,
    existing,
    forcedType: 'customers',
    idGenerator,
    reservedIds,
    allowEmptyRows: true,
  });

  const augmentedParties = [
    ...existing.parties,
    ...customersPreview.partiesToInsert.map((p) => ({
      ...p,
      userId: undefined,
    })),
  ];

  const sitesPreview = sitesCsv.trim()
    ? previewCsvImport({
        csvText: sitesCsv,
        existing: {
          ...existing,
          parties: augmentedParties,
        },
        forcedType: 'sites',
        idGenerator,
        reservedIds,
        partyIdRemap: customersPreview.partyIdRemap,
        allowEmptyRows: true,
      })
    : makeEmptyPreview('sites');

  const augmentedSites = [
    ...(existing.sites ?? []),
    ...sitesPreview.sitesToInsert.map((s) => ({
      ...s,
      userId: undefined,
    })),
  ];

  const transactionsPreview = previewCsvImport({
    csvText: transactionsCsv,
    existing: {
      ...existing,
      parties: augmentedParties,
      sites: augmentedSites,
    },
    forcedType: 'transactions',
    idGenerator,
    reservedIds,
    partyIdRemap: customersPreview.partyIdRemap,
    siteIdRemap: sitesPreview.siteIdRemap,
    allowEmptyRows: true,
  });

  const partiesAfterTx = [
    ...augmentedParties,
    ...transactionsPreview.autoCreateParties.map((p) => ({
      ...p,
      userId: undefined,
    })),
  ];

  const mergedPartyRemap = {
    ...customersPreview.partyIdRemap,
    ...transactionsPreview.partyIdRemap,
  };

  const siteEntriesPreview = siteEntriesCsv.trim()
    ? previewCsvImport({
        csvText: siteEntriesCsv,
        existing: {
          ...existing,
          parties: partiesAfterTx,
          sites: augmentedSites,
        },
        forcedType: 'site_entries',
        idGenerator,
        reservedIds,
        partyIdRemap: mergedPartyRemap,
        siteIdRemap: sitesPreview.siteIdRemap,
        transactionIdRemap: transactionsPreview.transactionIdRemap,
        allowEmptyRows: true,
      })
    : makeEmptyPreview('site_entries');

  const paymentsPreview = previewCsvImport({
    csvText: paymentsCsv,
    existing,
    forcedType: 'payments',
    idGenerator,
    reservedIds,
    allowEmptyRows: true,
  });

  const productsPreview = previewCsvImport({
    csvText: productsCsv,
    existing,
    forcedType: 'products',
    idGenerator,
    reservedIds,
    allowEmptyRows: true,
  });

  // Extract bundled bill attachments referenced by records to insert
  const attachments: Record<string, PreviewAttachmentEntry> = {};
  const attachmentRefs: { path: string; name: string; mime: string }[] = [];
  for (const tx of transactionsPreview.transactionsToInsert) {
    if (tx.attachmentPath && isSafeAttachmentZipPath(tx.attachmentPath)) {
      attachmentRefs.push({
        path: tx.attachmentPath,
        name: tx.billName || 'bill',
        mime: tx.billMime || 'application/octet-stream',
      });
    }
  }
  for (const entry of siteEntriesPreview.siteEntriesToInsert) {
    if (entry.attachmentPath && isSafeAttachmentZipPath(entry.attachmentPath)) {
      attachmentRefs.push({
        path: entry.attachmentPath,
        name: entry.billName || 'bill',
        mime: entry.billMime || 'application/octet-stream',
      });
    }
  }

  for (const ref of attachmentRefs) {
    if (attachments[ref.path]) continue;
    const entry = zip.file(ref.path);
    if (!entry) continue;
    try {
      const bytes = await entry.async('uint8array');
      attachments[ref.path] = {
        bytes,
        name: ref.name,
        mimeType: ref.mime,
      };
    } catch {
      // Skip unreadable attachment gracefully so DB restore never blocks
    }
  }

  return {
    manifest,
    customers: customersPreview,
    sites: sitesPreview,
    transactions: transactionsPreview,
    siteEntries: siteEntriesPreview,
    payments: paymentsPreview,
    products: productsPreview,
    attachments,
    totalToImport:
      customersPreview.validCount +
      sitesPreview.validCount +
      transactionsPreview.validCount +
      siteEntriesPreview.validCount +
      paymentsPreview.validCount +
      productsPreview.validCount,
    totalSkippedDuplicates:
      customersPreview.duplicateCount +
      sitesPreview.duplicateCount +
      transactionsPreview.duplicateCount +
      siteEntriesPreview.duplicateCount +
      paymentsPreview.duplicateCount +
      productsPreview.duplicateCount,
    totalErrors:
      customersPreview.errorCount +
      sitesPreview.errorCount +
      transactionsPreview.errorCount +
      siteEntriesPreview.errorCount +
      paymentsPreview.errorCount +
      productsPreview.errorCount,
  };
}

export async function previewBackupZipForUser(
  userId: string,
  zipBytes: Uint8Array
): Promise<BackupPreviewResult> {
  const [existing, reservedIds] = await Promise.all([
    getUserSnapshot(userId),
    getReservedIds(),
  ]);
  return parseAndValidateBackupZip({
    zipBytes,
    existing,
    idGenerator: generateId,
    reservedIds,
  });
}

export async function restoreBackupForUser(
  userId: string,
  preview: BackupPreviewResult
): Promise<RestoreBackupResult> {
  const restoredAttachmentUris: Record<string, string> = {};
  for (const [zipPath, att] of Object.entries(preview.attachments ?? {})) {
    try {
      restoredAttachmentUris[zipPath] = await restoreBillAttachmentFile({
        bytes: att.bytes,
        name: att.name,
        mimeType: att.mimeType,
      });
    } catch {
      // Non-fatal: record still restores cleanly without crashing
    }
  }

  const db = await getDatabase();

  let importedCustomers = 0;
  let importedSites = 0;
  let importedTransactions = 0;
  let importedSiteEntries = 0;
  let importedPayments = 0;
  let importedProducts = 0;

  // Atomic SQLite transaction in dependency order (parties -> sites -> transactions -> site_entries)
  await db.withTransactionAsync(async () => {
    importedCustomers = await insertPreviewWithinDb(db, userId, preview.customers);
    importedSites = await insertPreviewWithinDb(db, userId, preview.sites);
    importedTransactions = await insertPreviewWithinDb(
      db,
      userId,
      preview.transactions,
      restoredAttachmentUris
    );
    importedSiteEntries = await insertPreviewWithinDb(
      db,
      userId,
      preview.siteEntries,
      restoredAttachmentUris
    );
    importedPayments = await insertPreviewWithinDb(db, userId, preview.payments);
    importedProducts = await insertPreviewWithinDb(db, userId, preview.products);
  });

  return {
    imported: {
      customers: importedCustomers,
      sites: importedSites,
      transactions: importedTransactions,
      siteEntries: importedSiteEntries,
      payments: importedPayments,
      products: importedProducts,
    },
    skippedDuplicates: preview.totalSkippedDuplicates,
    errorCount: preview.totalErrors,
  };
}
