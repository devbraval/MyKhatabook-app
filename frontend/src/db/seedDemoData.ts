import { getDatabase } from '@/db/database';
import {
  buildDemoLedgerDataset,
  DEMO_USER_CREDENTIALS,
} from '@/db/demoDataset';
import { UserProfile } from '@/types/khatabook';
import { generateId, hashPassword } from '@/utils/crypto';

export interface SeedDemoSummary {
  customers: number;
  suppliers: number;
  sites: number;
  products: number;
  transactions: number;
  siteEntries: number;
  cashbookEntries: number;
  monthsCovered: number;
}

/**
 * Inserts the deterministic 3+ month dummy ledger dataset into SQLite for `userId`
 * inside a single atomic transaction. Uses `INSERT OR IGNORE` on deterministic IDs
 * so re-running never creates duplicates or overwrites user-entered rows.
 */
export async function seedDemoDataForUser(
  userId: string
): Promise<SeedDemoSummary> {
  const db = await getDatabase();
  const dataset = buildDemoLedgerDataset(userId, new Date());
  const nowIso = new Date().toISOString();

  await db.withTransactionAsync(async () => {
    for (const party of dataset.parties) {
      await db.runAsync(
        `INSERT OR IGNORE INTO parties (id, user_id, name, phone, type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          party.id,
          userId,
          party.name,
          party.phone,
          party.type,
          party.createdAt,
          party.updatedAt,
        ]
      );
    }

    for (const site of dataset.sites) {
      await db.runAsync(
        `INSERT OR IGNORE INTO sites (id, user_id, customer_id, name, location, created_at, updated_at)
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
    }

    for (const product of dataset.products) {
      await db.runAsync(
        `INSERT OR IGNORE INTO products (id, user_id, name, sku, price, stock, unit, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          product.id,
          userId,
          product.name,
          product.sku,
          product.price,
          product.stock,
          product.unit,
          product.createdAt,
          product.updatedAt,
        ]
      );
    }

    for (const tx of dataset.transactions) {
      await db.runAsync(
        `INSERT OR REPLACE INTO transactions (
          id, user_id, party_id, type, amount, payment_method, note, date,
          site_id, bill_uri, bill_name, bill_mime, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          tx.id,
          userId,
          tx.partyId,
          tx.type,
          tx.amount,
          tx.paymentMethod ?? 'cash',
          tx.note,
          tx.date,
          tx.siteId ?? '',
          tx.billUri ?? '',
          tx.billName ?? '',
          tx.billMime ?? '',
          nowIso,
          nowIso,
        ]
      );
    }

    for (const entry of dataset.siteEntries) {
      await db.runAsync(
        `INSERT OR REPLACE INTO site_entries (
          id, user_id, site_id, customer_id, type, transaction_id, amount,
          note, bill_uri, bill_name, bill_mime, date, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          entry.id,
          userId,
          entry.siteId,
          entry.customerId,
          entry.type ?? 'gave',
          entry.transactionId ?? '',
          entry.amount,
          entry.note,
          entry.billUri,
          entry.billName,
          entry.billMime,
          entry.date,
          nowIso,
          nowIso,
        ]
      );
    }

    for (const cb of dataset.cashbookEntries) {
      await db.runAsync(
        `INSERT OR IGNORE INTO payments (
          id, user_id, type, amount, payment_mode, note, date, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          cb.id,
          userId,
          cb.type,
          cb.amount,
          cb.paymentMode,
          cb.note,
          cb.date,
          nowIso,
          nowIso,
        ]
      );
    }
  });

  const months = new Set(
    dataset.transactions.map((tx) => tx.date.slice(0, 7))
  );

  return {
    customers: dataset.parties.filter((p) => p.type === 'customer').length,
    suppliers: dataset.parties.filter((p) => p.type === 'supplier').length,
    sites: dataset.sites.length,
    products: dataset.products.length,
    transactions: dataset.transactions.length,
    siteEntries: dataset.siteEntries.length,
    cashbookEntries: dataset.cashbookEntries.length,
    monthsCovered: months.size,
  };
}

/**
 * Automatically populates the 3+ month dummy dataset once per user account on the device
 * so reloading the app immediately displays sample customers, suppliers, sites, and history.
 */
export async function ensureDemoSeededOnceForUser(userId: string): Promise<void> {
  const db = await getDatabase();
  const prefKey = `demo_v2_auto_seeded:${userId}`;
  const existing = await db.getFirstAsync<{ value: string }>(
    'SELECT value FROM app_preferences WHERE key = ? LIMIT 1',
    [prefKey]
  );
  if (existing?.value === '1') {
    return;
  }

  await seedDemoDataForUser(userId);
  await db.runAsync(
    `INSERT OR REPLACE INTO app_preferences (key, value, updated_at) VALUES (?, '1', ?)`,
    [prefKey, new Date().toISOString()]
  );
}

/**
 * Ensures the dedicated demo account exists, populates it with the 3+ month
 * dummy dataset, sets it as the active session, and returns its profile.
 */
export async function loginOrCreateDemoAccount(): Promise<UserProfile> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<{
    id: string;
    name: string;
    business_name: string;
    number: string;
  }>('SELECT id, name, business_name, number FROM users WHERE number = ?', [
    DEMO_USER_CREDENTIALS.number,
  ]);

  let profile: UserProfile;
  const now = new Date().toISOString();

  if (existing) {
    profile = {
      id: existing.id,
      name: existing.name,
      businessName: existing.business_name,
      number: existing.number,
    };
  } else {
    const id = generateId();
    const salt = generateId();
    const passwordHash = await hashPassword(DEMO_USER_CREDENTIALS.password, salt);

    await db.runAsync(
      `INSERT INTO users (id, name, business_name, number, password_hash, password_salt, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        id,
        DEMO_USER_CREDENTIALS.name,
        DEMO_USER_CREDENTIALS.businessName,
        DEMO_USER_CREDENTIALS.number,
        passwordHash,
        salt,
        now,
        now,
      ]
    );

    profile = {
      id,
      name: DEMO_USER_CREDENTIALS.name,
      businessName: DEMO_USER_CREDENTIALS.businessName,
      number: DEMO_USER_CREDENTIALS.number,
    };
  }

  await seedDemoDataForUser(profile.id);
  await db.runAsync(
    `INSERT OR REPLACE INTO app_session (id, user_id, updated_at) VALUES (1, ?, ?)`,
    [profile.id, now]
  );

  return profile;
}
