import JSZip from 'jszip';

import { getDatabase } from '@/db/database';
import {
  buildCustomersCsv,
  buildPaymentsCsv,
  buildProductsCsv,
  buildTransactionsCsv,
} from '@/services/exportService';
import { shareOrDownloadFile } from '@/services/fileSharing';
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

export interface BackupPreviewResult {
  manifest: BackupManifest;
  customers: CsvImportPreview;
  transactions: CsvImportPreview;
  payments: CsvImportPreview;
  products: CsvImportPreview;
  totalToImport: number;
  totalSkippedDuplicates: number;
  totalErrors: number;
}

export interface RestoreBackupResult {
  imported: {
    customers: number;
    transactions: number;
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

export async function createBackupZipBytes(
  user: UserProfile,
  snapshot: ExistingLedgerSnapshot
): Promise<{ filename: string; bytes: Uint8Array; manifest: BackupManifest }> {
  const { balanceByParty } = computeSummaryTotals(
    snapshot.parties,
    snapshot.transactions
  );

  const manifest: BackupManifest = {
    app: 'MyKhata',
    version: 1,
    exportedAt: new Date().toISOString(),
    businessName: user.businessName,
    ownerName: user.name,
    counts: {
      customers: snapshot.parties.length,
      transactions: snapshot.transactions.length,
      payments: snapshot.payments.length,
      products: snapshot.products.length,
    },
  };

  const zip = new JSZip();
  zip.file('manifest.json', JSON.stringify(manifest, null, 2));
  zip.file(
    'customers.csv',
    buildCustomersCsv(snapshot.parties, balanceByParty)
  );
  zip.file(
    'transactions.csv',
    buildTransactionsCsv(snapshot.transactions, snapshot.parties)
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
  const { filename, bytes, manifest } = await createBackupZipBytes(
    user,
    snapshot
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

  if (!customersFile || !transactionsFile || !paymentsFile || !productsFile) {
    throw new Error(
      'Incomplete backup: expected customers.csv, transactions.csv, payments.csv, and products.csv.'
    );
  }

  const [customersCsv, transactionsCsv, paymentsCsv, productsCsv] =
    await Promise.all([
      customersFile.async('string'),
      transactionsFile.async('string'),
      paymentsFile.async('string'),
      productsFile.async('string'),
    ]);

  const customersPreview = previewCsvImport({
    csvText: customersCsv,
    existing,
    forcedType: 'customers',
    idGenerator,
    reservedIds,
    allowEmptyRows: true,
  });

  // Include newly staged customers so transaction validation maps relationships cleanly
  const augmentedParties = [
    ...existing.parties,
    ...customersPreview.partiesToInsert.map((p) => ({
      ...p,
      userId: undefined,
    })),
  ];

  const transactionsPreview = previewCsvImport({
    csvText: transactionsCsv,
    existing: {
      ...existing,
      parties: augmentedParties,
    },
    forcedType: 'transactions',
    idGenerator,
    reservedIds,
    partyIdRemap: customersPreview.partyIdRemap,
    allowEmptyRows: true,
  });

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

  return {
    manifest,
    customers: customersPreview,
    transactions: transactionsPreview,
    payments: paymentsPreview,
    products: productsPreview,
    totalToImport:
      customersPreview.validCount +
      transactionsPreview.validCount +
      paymentsPreview.validCount +
      productsPreview.validCount,
    totalSkippedDuplicates:
      customersPreview.duplicateCount +
      transactionsPreview.duplicateCount +
      paymentsPreview.duplicateCount +
      productsPreview.duplicateCount,
    totalErrors:
      customersPreview.errorCount +
      transactionsPreview.errorCount +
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
  const db = await getDatabase();

  let importedCustomers = 0;
  let importedTransactions = 0;
  let importedPayments = 0;
  let importedProducts = 0;

  // Atomic SQLite transaction: automatically rolls back everything if any insert throws
  await db.withTransactionAsync(async () => {
    importedCustomers = await insertPreviewWithinDb(db, userId, preview.customers);
    importedTransactions = await insertPreviewWithinDb(
      db,
      userId,
      preview.transactions
    );
    importedPayments = await insertPreviewWithinDb(db, userId, preview.payments);
    importedProducts = await insertPreviewWithinDb(db, userId, preview.products);
  });

  return {
    imported: {
      customers: importedCustomers,
      transactions: importedTransactions,
      payments: importedPayments,
      products: importedProducts,
    },
    skippedDuplicates: preview.totalSkippedDuplicates,
    errorCount: preview.totalErrors,
  };
}
