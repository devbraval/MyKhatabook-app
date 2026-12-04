import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

const DB_NAME = 'mykhata.db';

let dbInstance: SQLiteDatabase | null = null;
let initPromise: Promise<SQLiteDatabase> | null = null;

async function initializeSchema(db: SQLiteDatabase): Promise<void> {
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;

    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      business_name TEXT NOT NULL,
      number TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      password_salt TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS app_session (
      id INTEGER PRIMARY KEY CHECK (id = 1),
      user_id TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS parties (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('customer', 'supplier')),
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS transactions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      party_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('gave', 'got')),
      amount REAL NOT NULL,
      payment_method TEXT NOT NULL DEFAULT 'cash',
      note TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      site_id TEXT NOT NULL DEFAULT '',
      bill_uri TEXT NOT NULL DEFAULT '',
      bill_name TEXT NOT NULL DEFAULT '',
      bill_mime TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (party_id) REFERENCES parties(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('in', 'out')),
      amount REAL NOT NULL,
      payment_mode TEXT NOT NULL DEFAULT 'cash',
      note TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS products (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      name TEXT NOT NULL,
      sku TEXT NOT NULL DEFAULT '',
      price REAL NOT NULL DEFAULT 0,
      stock INTEGER NOT NULL DEFAULT 0,
      unit TEXT NOT NULL DEFAULT 'pcs',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS sites (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      customer_id TEXT NOT NULL DEFAULT '',
      name TEXT NOT NULL,
      location TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS site_entries (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      site_id TEXT NOT NULL,
      customer_id TEXT NOT NULL DEFAULT '',
      type TEXT NOT NULL DEFAULT 'gave',
      transaction_id TEXT NOT NULL DEFAULT '',
      amount REAL NOT NULL,
      note TEXT NOT NULL DEFAULT '',
      bill_uri TEXT NOT NULL DEFAULT '',
      bill_name TEXT NOT NULL DEFAULT '',
      bill_mime TEXT NOT NULL DEFAULT '',
      date TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
      FOREIGN KEY (site_id) REFERENCES sites(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS app_preferences (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_parties_user ON parties(user_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_user ON transactions(user_id);
    CREATE INDEX IF NOT EXISTS idx_transactions_party ON transactions(party_id);
    CREATE INDEX IF NOT EXISTS idx_payments_user ON payments(user_id);
    CREATE INDEX IF NOT EXISTS idx_products_user ON products(user_id);
    CREATE INDEX IF NOT EXISTS idx_sites_user ON sites(user_id);
    CREATE INDEX IF NOT EXISTS idx_sites_customer ON sites(customer_id);
    CREATE INDEX IF NOT EXISTS idx_site_entries_user ON site_entries(user_id);
    CREATE INDEX IF NOT EXISTS idx_site_entries_site ON site_entries(site_id);
  `);

  // Safe migration for any existing local DB created with strict FK on sites.customer_id or missing columns
  const txCols = await db.getAllAsync<{ name: string }>(
    'PRAGMA table_info(transactions)'
  );
  const missingTxCols: [string, string][] = [
    ['site_id', "TEXT NOT NULL DEFAULT ''"],
    ['bill_uri', "TEXT NOT NULL DEFAULT ''"],
    ['bill_name', "TEXT NOT NULL DEFAULT ''"],
    ['bill_mime', "TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, def] of missingTxCols) {
    if (!txCols.some((c) => c.name === col)) {
      await db.execAsync(`ALTER TABLE transactions ADD COLUMN ${col} ${def}`);
    }
  }

  const entryCols = await db.getAllAsync<{ name: string }>(
    'PRAGMA table_info(site_entries)'
  );
  const missingEntryCols: [string, string][] = [
    ['customer_id', "TEXT NOT NULL DEFAULT ''"],
    ['type', "TEXT NOT NULL DEFAULT 'gave'"],
    ['transaction_id', "TEXT NOT NULL DEFAULT ''"],
  ];
  for (const [col, def] of missingEntryCols) {
    if (!entryCols.some((c) => c.name === col)) {
      await db.execAsync(`ALTER TABLE site_entries ADD COLUMN ${col} ${def}`);
    }
  }

  const siteFks = await db.getAllAsync<{ table: string }>(
    'PRAGMA foreign_key_list(sites)'
  );
  if (siteFks.some((fk) => fk.table === 'parties')) {
    await db.execAsync(`
      PRAGMA foreign_keys = OFF;
      CREATE TABLE IF NOT EXISTS sites_v2 (
        id TEXT PRIMARY KEY NOT NULL,
        user_id TEXT NOT NULL,
        customer_id TEXT NOT NULL DEFAULT '',
        name TEXT NOT NULL,
        location TEXT NOT NULL DEFAULT '',
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL,
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
      );
      INSERT INTO sites_v2 (id, user_id, customer_id, name, location, created_at, updated_at)
      SELECT id, user_id, customer_id, name, location, created_at, updated_at FROM sites;
      DROP TABLE sites;
      ALTER TABLE sites_v2 RENAME TO sites;
      CREATE INDEX IF NOT EXISTS idx_sites_user ON sites(user_id);
      CREATE INDEX IF NOT EXISTS idx_sites_customer ON sites(customer_id);
      PRAGMA foreign_keys = ON;
    `);
  }
}

export async function getDatabase(): Promise<SQLiteDatabase> {
  if (dbInstance) {
    return dbInstance;
  }

  if (!initPromise) {
    initPromise = (async () => {
      const db = await openDatabaseAsync(DB_NAME);
      await initializeSchema(db);
      dbInstance = db;
      return db;
    })();
  }

  return initPromise;
}
