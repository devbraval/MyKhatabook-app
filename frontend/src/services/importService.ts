import type { SQLiteDatabase } from 'expo-sqlite';

import { getDatabase } from '@/db/database';
import {
  partiesRepo,
  paymentsRepo,
  productsRepo,
  sitesRepo,
  transactionsRepo,
} from '@/db/repositories';
import {
  CsvImportPreview,
  ExistingLedgerSnapshot,
  previewCsvImport,
  ReservedIdSets,
} from '@/services/importValidation';
import { CsvEntityType } from '@/types/khatabook';
import { generateId } from '@/utils/crypto';

export interface ImportExecutionResult {
  imported: number;
  autoCreatedParties: number;
  skippedDuplicates: number;
  errorCount: number;
}

export async function getUserSnapshot(
  userId: string
): Promise<ExistingLedgerSnapshot> {
  const [parties, transactions, payments, products, sites, siteEntries] =
    await Promise.all([
      partiesRepo.listByUser(userId),
      transactionsRepo.listByUser(userId),
      paymentsRepo.listByUser(userId),
      productsRepo.listByUser(userId),
      sitesRepo.listSitesByUser(userId),
      sitesRepo.listEntriesByUser(userId),
    ]);
  return { parties, transactions, payments, products, sites, siteEntries };
}

export async function getReservedIds(): Promise<ReservedIdSets> {
  const db = await getDatabase();
  const [partyRows, txRows, paymentRows, productRows, siteRows, siteEntryRows] =
    await Promise.all([
      db.getAllAsync<{ id: string }>('SELECT id FROM parties'),
      db.getAllAsync<{ id: string }>('SELECT id FROM transactions'),
      db.getAllAsync<{ id: string }>('SELECT id FROM payments'),
      db.getAllAsync<{ id: string }>('SELECT id FROM products'),
      db.getAllAsync<{ id: string }>('SELECT id FROM sites'),
      db.getAllAsync<{ id: string }>('SELECT id FROM site_entries'),
    ]);

  return {
    parties: new Set(partyRows.map((r) => r.id)),
    transactions: new Set(txRows.map((r) => r.id)),
    payments: new Set(paymentRows.map((r) => r.id)),
    products: new Set(productRows.map((r) => r.id)),
    sites: new Set(siteRows.map((r) => r.id)),
    siteEntries: new Set(siteEntryRows.map((r) => r.id)),
  };
}

export async function previewCsvForUser(params: {
  userId: string;
  csvText: string;
  forcedType?: CsvEntityType;
}): Promise<CsvImportPreview> {
  const [existing, reservedIds] = await Promise.all([
    getUserSnapshot(params.userId),
    getReservedIds(),
  ]);

  return previewCsvImport({
    csvText: params.csvText,
    existing,
    forcedType: params.forcedType,
    idGenerator: generateId,
    reservedIds,
  });
}

export async function insertPreviewWithinDb(
  db: SQLiteDatabase,
  userId: string,
  preview: CsvImportPreview,
  restoredAttachmentUris: Record<string, string> = {}
): Promise<number> {
  const now = new Date().toISOString();
  let inserted = 0;

  for (const p of [...preview.autoCreateParties, ...preview.partiesToInsert]) {
    await db.runAsync(
      `INSERT INTO parties (id, user_id, name, phone, type, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [p.id, userId, p.name, p.phone, p.type, p.createdAt, p.updatedAt]
    );
    if (preview.partiesToInsert.includes(p)) {
      inserted += 1;
    }
  }

  for (const site of preview.sitesToInsert) {
    await db.runAsync(
      `INSERT INTO sites (id, user_id, customer_id, name, location, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        site.id,
        userId,
        site.customerId,
        site.name,
        site.location,
        site.createdAt,
        site.updatedAt,
      ]
    );
    inserted += 1;
  }

  for (const tx of preview.transactionsToInsert) {
    const billUri =
      (tx.attachmentPath && restoredAttachmentUris[tx.attachmentPath]) ||
      tx.billUri ||
      '';
    await db.runAsync(
      `INSERT INTO transactions (id, user_id, party_id, type, amount, payment_method, note, date, site_id, bill_uri, bill_name, bill_mime, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        tx.id,
        userId,
        tx.partyId,
        tx.type,
        tx.amount,
        tx.paymentMethod,
        tx.note,
        tx.date,
        tx.siteId ?? '',
        billUri,
        tx.billName ?? '',
        tx.billMime ?? '',
        now,
        now,
      ]
    );
    inserted += 1;
  }

  for (const entry of preview.siteEntriesToInsert) {
    const billUri =
      (entry.attachmentPath && restoredAttachmentUris[entry.attachmentPath]) ||
      entry.billUri ||
      '';
    await db.runAsync(
      `INSERT INTO site_entries (id, user_id, site_id, customer_id, type, transaction_id, amount, note, bill_uri, bill_name, bill_mime, date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        entry.id,
        userId,
        entry.siteId,
        entry.customerId,
        entry.type,
        entry.transactionId,
        entry.amount,
        entry.note,
        billUri,
        entry.billName ?? '',
        entry.billMime ?? '',
        entry.date,
        now,
        now,
      ]
    );
    inserted += 1;
  }

  for (const pay of preview.paymentsToInsert) {
    await db.runAsync(
      `INSERT INTO payments (id, user_id, type, amount, payment_mode, note, date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        pay.id,
        userId,
        pay.type,
        pay.amount,
        pay.paymentMode,
        pay.note,
        pay.date,
        now,
        now,
      ]
    );
    inserted += 1;
  }

  for (const prod of preview.productsToInsert) {
    await db.runAsync(
      `INSERT INTO products (id, user_id, name, sku, price, stock, unit, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        prod.id,
        userId,
        prod.name,
        prod.sku,
        prod.price,
        prod.stock,
        prod.unit,
        prod.createdAt,
        prod.updatedAt,
      ]
    );
    inserted += 1;
  }

  return inserted;
}

export async function executeCsvImport(
  userId: string,
  preview: CsvImportPreview
): Promise<ImportExecutionResult> {
  const db = await getDatabase();
  let imported = 0;

  await db.withTransactionAsync(async () => {
    imported = await insertPreviewWithinDb(db, userId, preview);
  });

  return {
    imported,
    autoCreatedParties: preview.autoCreateParties.length,
    skippedDuplicates: preview.duplicateCount,
    errorCount: preview.errorCount,
  };
}
