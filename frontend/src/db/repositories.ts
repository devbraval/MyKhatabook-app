import { getDatabase } from '@/db/database';
import {
  CashbookEntry,
  CashbookType,
  Party,
  PartyType,
  PaymentMethod,
  Product,
  Site,
  SiteEntry,
  Transaction,
  TransactionType,
  UserProfile,
} from '@/types/khatabook';
import { generateId, hashPassword } from '@/utils/crypto';
import { normalizePaymentMethod } from '@/utils/ledgerAnalytics';

interface UserRow {
  id: string;
  name: string;
  business_name: string;
  number: string;
  password_hash: string;
  password_salt: string;
}

interface PartyRow {
  id: string;
  user_id: string;
  name: string;
  phone: string;
  type: PartyType;
  created_at: string;
  updated_at: string;
}

interface TransactionRow {
  id: string;
  user_id: string;
  party_id: string;
  type: TransactionType;
  amount: number;
  payment_method: string;
  note: string;
  date: string;
  site_id?: string;
  bill_uri?: string;
  bill_name?: string;
  bill_mime?: string;
}

interface PaymentRow {
  id: string;
  user_id: string;
  type: CashbookType;
  amount: number;
  payment_mode: string;
  note: string;
  date: string;
}

interface ProductRow {
  id: string;
  user_id: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  unit: string;
  created_at: string;
  updated_at: string;
}

interface SiteRow {
  id: string;
  user_id: string;
  customer_id: string;
  name: string;
  location: string;
  created_at: string;
  updated_at: string;
}

interface SiteEntryRow {
  id: string;
  user_id: string;
  site_id: string;
  customer_id: string;
  type?: TransactionType;
  transaction_id?: string;
  amount: number;
  note: string;
  bill_uri: string;
  bill_name: string;
  bill_mime: string;
  date: string;
}

function mapUser(row: UserRow): UserProfile {
  return {
    id: row.id,
    name: row.name,
    businessName: row.business_name,
    number: row.number,
  };
}

function mapParty(row: PartyRow): Party {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    phone: row.phone,
    type: row.type,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapTransaction(row: TransactionRow): Transaction {
  return {
    id: row.id,
    userId: row.user_id,
    partyId: row.party_id,
    type: row.type,
    amount: Number(row.amount),
    paymentMethod: normalizePaymentMethod(row.payment_method),
    note: row.note ?? '',
    date: row.date,
    siteId: row.site_id ?? '',
    billUri: row.bill_uri ?? '',
    billName: row.bill_name ?? '',
    billMime: row.bill_mime ?? '',
  };
}

function mapPayment(row: PaymentRow): CashbookEntry {
  return {
    id: row.id,
    userId: row.user_id,
    type: row.type,
    amount: Number(row.amount),
    paymentMode: normalizePaymentMethod(row.payment_mode),
    note: row.note ?? '',
    date: row.date,
  };
}

function mapProduct(row: ProductRow): Product {
  return {
    id: row.id,
    userId: row.user_id,
    name: row.name,
    sku: row.sku ?? '',
    price: Number(row.price),
    stock: Number(row.stock),
    unit: row.unit ?? 'pcs',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export const authRepo = {
  async getSessionUser(): Promise<UserProfile | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<UserRow>(
      `SELECT u.id, u.name, u.business_name, u.number, u.password_hash, u.password_salt
       FROM app_session s
       INNER JOIN users u ON u.id = s.user_id
       WHERE s.id = 1`
    );
    return row ? mapUser(row) : null;
  },

  async register(input: {
    name: string;
    businessName: string;
    number: string;
    password: string;
  }): Promise<UserProfile> {
    const db = await getDatabase();
    const cleanedNumber = input.number.replace(/\D/g, '');

    const existing = await db.getFirstAsync<{ id: string }>(
      'SELECT id FROM users WHERE number = ?',
      [cleanedNumber]
    );
    if (existing) {
      throw new Error('An account with this mobile number already exists.');
    }

    const id = generateId();
    const salt = generateId();
    const passwordHash = await hashPassword(input.password, salt);
    const now = new Date().toISOString();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO users (id, name, business_name, number, password_hash, password_salt, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          input.name.trim(),
          input.businessName.trim(),
          cleanedNumber,
          passwordHash,
          salt,
          now,
          now,
        ]
      );
      await db.runAsync(
        `INSERT OR REPLACE INTO app_session (id, user_id, updated_at) VALUES (1, ?, ?)`,
        [id, now]
      );
    });

    return {
      id,
      name: input.name.trim(),
      businessName: input.businessName.trim(),
      number: cleanedNumber,
    };
  },

  async login(input: { number: string; password: string }): Promise<UserProfile> {
    const db = await getDatabase();
    const cleanedNumber = input.number.replace(/\D/g, '');
    const row = await db.getFirstAsync<UserRow>(
      `SELECT id, name, business_name, number, password_hash, password_salt
       FROM users WHERE number = ?`,
      [cleanedNumber]
    );
    if (!row) {
      throw new Error('Invalid mobile number or password.');
    }

    const computedHash = await hashPassword(input.password, row.password_salt);
    if (computedHash !== row.password_hash) {
      throw new Error('Invalid mobile number or password.');
    }

    const now = new Date().toISOString();
    await db.runAsync(
      `INSERT OR REPLACE INTO app_session (id, user_id, updated_at) VALUES (1, ?, ?)`,
      [row.id, now]
    );

    return mapUser(row);
  },

  async updateProfile(
    userId: string,
    updates: { name?: string; businessName?: string }
  ): Promise<UserProfile> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<UserRow>(
      `SELECT id, name, business_name, number, password_hash, password_salt FROM users WHERE id = ?`,
      [userId]
    );
    if (!existing) {
      throw new Error('User not found.');
    }

    const nextName =
      typeof updates.name === 'string' && updates.name.trim()
        ? updates.name.trim()
        : existing.name;
    const nextBusiness =
      typeof updates.businessName === 'string' && updates.businessName.trim()
        ? updates.businessName.trim()
        : existing.business_name;
    const now = new Date().toISOString();

    await db.runAsync(
      `UPDATE users SET name = ?, business_name = ?, updated_at = ? WHERE id = ?`,
      [nextName, nextBusiness, now, userId]
    );

    return {
      id: existing.id,
      name: nextName,
      businessName: nextBusiness,
      number: existing.number,
    };
  },

  async logout(): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM app_session WHERE id = 1');
  },
};

export const partiesRepo = {
  async listByUser(userId: string): Promise<Party[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<PartyRow>(
      'SELECT * FROM parties WHERE user_id = ? ORDER BY updated_at DESC',
      [userId]
    );
    return rows.map(mapParty);
  },

  async findById(userId: string, partyId: string): Promise<Party | null> {
    const db = await getDatabase();
    const row = await db.getFirstAsync<PartyRow>(
      'SELECT * FROM parties WHERE id = ? AND user_id = ?',
      [partyId, userId]
    );
    return row ? mapParty(row) : null;
  },

  async create(
    userId: string,
    input: {
      name: string;
      phone: string;
      type: PartyType;
      openingBalance?: number;
      openingType?: TransactionType;
      paymentMethod?: PaymentMethod;
      openingDate?: string;
    }
  ): Promise<{ party: Party; openingTransaction: Transaction | null }> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const partyId = generateId();
    const cleanedPhone = input.phone.replace(/\D/g, '');
    const partyType: PartyType =
      input.type === 'supplier' ? 'supplier' : 'customer';

    const party: Party = {
      id: partyId,
      userId,
      name: input.name.trim(),
      phone: cleanedPhone,
      type: partyType,
      createdAt: now,
      updatedAt: now,
    };

    let openingTransaction: Transaction | null = null;
    const openingAmount = Number(input.openingBalance ?? 0);

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO parties (id, user_id, name, phone, type, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [party.id, userId, party.name, party.phone, party.type, now, now]
      );

      if (!Number.isNaN(openingAmount) && openingAmount > 0) {
        const txType: TransactionType =
          input.openingType === 'got' ? 'got' : 'gave';
        const method = normalizePaymentMethod(input.paymentMethod);
        const note =
          partyType === 'supplier'
            ? txType === 'got'
              ? 'Opening purchase'
              : 'Opening payment'
            : 'Opening balance';
        const txDate = input.openingDate || now;
        const txId = generateId();

        await db.runAsync(
          `INSERT INTO transactions (id, user_id, party_id, type, amount, payment_method, note, date, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [txId, userId, party.id, txType, openingAmount, method, note, txDate, now, now]
        );

        openingTransaction = {
          id: txId,
          userId,
          partyId: party.id,
          type: txType,
          amount: openingAmount,
          paymentMethod: method,
          note,
          date: txDate,
        };
      }
    });

    return { party, openingTransaction };
  },

  async update(
    userId: string,
    partyId: string,
    updates: { name?: string; phone?: string; type?: PartyType }
  ): Promise<Party> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<PartyRow>(
      'SELECT * FROM parties WHERE id = ? AND user_id = ?',
      [partyId, userId]
    );
    if (!existing) {
      throw new Error('Party not found.');
    }

    const nextName =
      typeof updates.name === 'string' && updates.name.trim()
        ? updates.name.trim()
        : existing.name;
    const cleanedPhone =
      typeof updates.phone === 'string'
        ? updates.phone.replace(/\D/g, '')
        : existing.phone;
    const nextPhone = cleanedPhone.length >= 10 ? cleanedPhone : existing.phone;
    const nextType: PartyType =
      updates.type === 'supplier' || updates.type === 'customer'
        ? updates.type
        : existing.type;
    const now = new Date().toISOString();

    await db.runAsync(
      `UPDATE parties
       SET name = ?, phone = ?, type = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [nextName, nextPhone, nextType, now, partyId, userId]
    );

    return {
      id: existing.id,
      userId,
      name: nextName,
      phone: nextPhone,
      type: nextType,
      createdAt: existing.created_at,
      updatedAt: now,
    };
  },

  async remove(userId: string, partyId: string): Promise<void> {
    const db = await getDatabase();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'DELETE FROM site_entries WHERE customer_id = ? AND user_id = ?',
        [partyId, userId]
      );
      await db.runAsync(
        'DELETE FROM transactions WHERE party_id = ? AND user_id = ?',
        [partyId, userId]
      );
      await db.runAsync('DELETE FROM parties WHERE id = ? AND user_id = ?', [
        partyId,
        userId,
      ]);
    });
  },
};

export const transactionsRepo = {
  async listByUser(userId: string, partyId?: string): Promise<Transaction[]> {
    const db = await getDatabase();
    const rows = partyId
      ? await db.getAllAsync<TransactionRow>(
          'SELECT * FROM transactions WHERE user_id = ? AND party_id = ? ORDER BY date DESC, created_at DESC',
          [userId, partyId]
        )
      : await db.getAllAsync<TransactionRow>(
          'SELECT * FROM transactions WHERE user_id = ? ORDER BY date DESC, created_at DESC',
          [userId]
        );
    return rows.map(mapTransaction);
  },

  async create(
    userId: string,
    input: {
      partyId: string;
      type: TransactionType;
      amount: number;
      paymentMethod?: PaymentMethod;
      note?: string;
      date?: string;
      siteId?: string;
      billUri?: string;
      billName?: string;
      billMime?: string;
    }
  ): Promise<Transaction> {
    const db = await getDatabase();
    const party = await partiesRepo.findById(userId, input.partyId);
    if (!party) {
      throw new Error('Party not found.');
    }

    const cleanSiteId = (input.siteId ?? '').trim();
    if (cleanSiteId) {
      const site = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM sites WHERE id = ? AND user_id = ?',
        [cleanSiteId, userId]
      );
      if (!site) {
        throw new Error('Selected site not found.');
      }
    }

    const now = new Date().toISOString();
    const txDate = input.date || now;
    const id = generateId();
    const method = normalizePaymentMethod(input.paymentMethod);
    const note = (input.note ?? '').trim();
    const billUri = input.billUri ?? '';
    const billName = input.billName ?? '';
    const billMime = input.billMime ?? '';

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO transactions (id, user_id, party_id, type, amount, payment_method, note, date, site_id, bill_uri, bill_name, bill_mime, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          userId,
          party.id,
          input.type,
          input.amount,
          method,
          note,
          txDate,
          cleanSiteId,
          billUri,
          billName,
          billMime,
          now,
          now,
        ]
      );
      await db.runAsync(
        'UPDATE parties SET updated_at = ? WHERE id = ? AND user_id = ?',
        [now, party.id, userId]
      );

      if (cleanSiteId) {
        const siteEntryId = generateId();
        await db.runAsync(
          `INSERT INTO site_entries (id, user_id, site_id, customer_id, type, transaction_id, amount, note, bill_uri, bill_name, bill_mime, date, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            siteEntryId,
            userId,
            cleanSiteId,
            party.id,
            input.type,
            id,
            input.amount,
            note,
            billUri,
            billName,
            billMime,
            txDate,
            now,
            now,
          ]
        );
        await db.runAsync(
          'UPDATE sites SET updated_at = ? WHERE id = ? AND user_id = ?',
          [now, cleanSiteId, userId]
        );
      }
    });

    return {
      id,
      userId,
      partyId: party.id,
      type: input.type,
      amount: input.amount,
      paymentMethod: method,
      note,
      date: txDate,
      siteId: cleanSiteId,
      billUri,
      billName,
      billMime,
    };
  },

  async update(
    userId: string,
    txId: string,
    updates: {
      type?: TransactionType;
      amount?: number;
      paymentMethod?: PaymentMethod;
      note?: string;
      date?: string;
      siteId?: string;
      billUri?: string;
      billName?: string;
      billMime?: string;
    }
  ): Promise<Transaction> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<TransactionRow>(
      'SELECT * FROM transactions WHERE id = ? AND user_id = ?',
      [txId, userId]
    );
    if (!existing) {
      throw new Error('Transaction not found.');
    }

    const nextType = updates.type ?? existing.type;

    const nextAmount = updates.amount ?? existing.amount;
    const nextMethod =
      updates.paymentMethod !== undefined
        ? normalizePaymentMethod(updates.paymentMethod)
        : normalizePaymentMethod(existing.payment_method);
    const nextNote =
      typeof updates.note === 'string' ? updates.note.trim() : existing.note;
    const nextDate = updates.date ?? existing.date;
    const nextSiteId = updates.siteId ?? existing.site_id ?? '';
    const nextBillUri = updates.billUri ?? existing.bill_uri ?? '';
    const nextBillName = updates.billName ?? existing.bill_name ?? '';
    const nextBillMime = updates.billMime ?? existing.bill_mime ?? '';
    const now = new Date().toISOString();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE transactions
         SET type = ?, amount = ?, payment_method = ?, note = ?, date = ?, site_id = ?, bill_uri = ?, bill_name = ?, bill_mime = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
        [
          nextType,
          nextAmount,
          nextMethod,
          nextNote,
          nextDate,
          nextSiteId,
          nextBillUri,
          nextBillName,
          nextBillMime,
          now,
          txId,
          userId,
        ]
      );
      await db.runAsync(
        'UPDATE parties SET updated_at = ? WHERE id = ? AND user_id = ?',
        [now, existing.party_id, userId]
      );

      const linkedEntry = await db.getFirstAsync<{ id: string }>(
        'SELECT id FROM site_entries WHERE transaction_id = ? AND user_id = ?',
        [txId, userId]
      );
      if (linkedEntry) {
        if (nextSiteId) {
          await db.runAsync(
            `UPDATE site_entries
             SET site_id = ?, type = ?, amount = ?, note = ?, bill_uri = ?, bill_name = ?, bill_mime = ?, date = ?, updated_at = ?
             WHERE id = ? AND user_id = ?`,
            [
              nextSiteId,
              nextType,
              nextAmount,
              nextNote,
              nextBillUri,
              nextBillName,
              nextBillMime,
              nextDate,
              now,
              linkedEntry.id,
              userId,
            ]
          );
          await db.runAsync(
            'UPDATE sites SET updated_at = ? WHERE id = ? AND user_id = ?',
            [now, nextSiteId, userId]
          );
        } else {
          await db.runAsync(
            'DELETE FROM site_entries WHERE id = ? AND user_id = ?',
            [linkedEntry.id, userId]
          );
        }
      } else if (nextSiteId) {
        const entryId = generateId();
        await db.runAsync(
          `INSERT INTO site_entries (id, user_id, site_id, customer_id, type, transaction_id, amount, note, bill_uri, bill_name, bill_mime, date, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            entryId,
            userId,
            nextSiteId,
            existing.party_id,
            nextType,
            txId,
            nextAmount,
            nextNote,
            nextBillUri,
            nextBillName,
            nextBillMime,
            nextDate,
            now,
            now,
          ]
        );
      }
    });

    return {
      id: existing.id,
      userId,
      partyId: existing.party_id,
      type: nextType,
      amount: nextAmount,
      paymentMethod: nextMethod,
      note: nextNote,
      date: nextDate,
      siteId: nextSiteId,
      billUri: nextBillUri,
      billName: nextBillName,
      billMime: nextBillMime,
    };
  },

  async remove(userId: string, txId: string): Promise<void> {
    const db = await getDatabase();
    await db.withTransactionAsync(async () => {
      await db.runAsync(
        'DELETE FROM site_entries WHERE transaction_id = ? AND user_id = ?',
        [txId, userId]
      );
      await db.runAsync('DELETE FROM transactions WHERE id = ? AND user_id = ?', [
        txId,
        userId,
      ]);
    });
  },
};

export const paymentsRepo = {
  async listByUser(userId: string): Promise<CashbookEntry[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<PaymentRow>(
      'SELECT * FROM payments WHERE user_id = ? ORDER BY date DESC, created_at DESC',
      [userId]
    );
    return rows.map(mapPayment);
  },

  async create(
    userId: string,
    input: {
      type: CashbookType;
      amount: number;
      paymentMode?: PaymentMethod | 'online';
      note?: string;
      date?: string;
    }
  ): Promise<CashbookEntry> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const entryDate = input.date || now;
    const id = generateId();
    const mode = normalizePaymentMethod(input.paymentMode);
    const note = (input.note ?? '').trim();

    await db.runAsync(
      `INSERT INTO payments (id, user_id, type, amount, payment_mode, note, date, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [id, userId, input.type, input.amount, mode, note, entryDate, now, now]
    );

    return {
      id,
      userId,
      type: input.type,
      amount: input.amount,
      paymentMode: mode,
      note,
      date: entryDate,
    };
  },

  async update(
    userId: string,
    entryId: string,
    updates: {
      type?: CashbookType;
      amount?: number;
      paymentMode?: PaymentMethod | 'online';
      note?: string;
      date?: string;
    }
  ): Promise<CashbookEntry> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<PaymentRow>(
      'SELECT * FROM payments WHERE id = ? AND user_id = ?',
      [entryId, userId]
    );
    if (!existing) {
      throw new Error('Payment entry not found.');
    }

    const nextType = updates.type ?? existing.type;
    const nextAmount = updates.amount ?? existing.amount;
    const nextMode =
      updates.paymentMode !== undefined
        ? normalizePaymentMethod(updates.paymentMode)
        : normalizePaymentMethod(existing.payment_mode);
    const nextNote =
      typeof updates.note === 'string' ? updates.note.trim() : existing.note;
    const nextDate = updates.date ?? existing.date;
    const now = new Date().toISOString();

    await db.runAsync(
      `UPDATE payments
       SET type = ?, amount = ?, payment_mode = ?, note = ?, date = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [nextType, nextAmount, nextMode, nextNote, nextDate, now, entryId, userId]
    );

    return {
      id: existing.id,
      userId,
      type: nextType,
      amount: nextAmount,
      paymentMode: nextMode,
      note: nextNote,
      date: nextDate,
    };
  },

  async remove(userId: string, entryId: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM payments WHERE id = ? AND user_id = ?', [
      entryId,
      userId,
    ]);
  },
};

export const productsRepo = {
  async listByUser(userId: string): Promise<Product[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<ProductRow>(
      'SELECT * FROM products WHERE user_id = ? ORDER BY updated_at DESC',
      [userId]
    );
    return rows.map(mapProduct);
  },

  async create(
    userId: string,
    input: {
      name: string;
      sku?: string;
      price: number;
      stock?: number;
      unit?: string;
    }
  ): Promise<Product> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const id = generateId();
    const product: Product = {
      id,
      userId,
      name: input.name.trim(),
      sku: (input.sku ?? '').trim(),
      price: Number(input.price) || 0,
      stock: Math.max(0, Math.round(Number(input.stock ?? 0))),
      unit: (input.unit ?? 'pcs').trim() || 'pcs',
      createdAt: now,
      updatedAt: now,
    };

    await db.runAsync(
      `INSERT INTO products (id, user_id, name, sku, price, stock, unit, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        product.id,
        userId,
        product.name,
        product.sku,
        product.price,
        product.stock,
        product.unit,
        now,
        now,
      ]
    );

    return product;
  },

  async update(
    userId: string,
    productId: string,
    updates: {
      name?: string;
      sku?: string;
      price?: number;
      stock?: number;
      unit?: string;
    }
  ): Promise<Product> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<ProductRow>(
      'SELECT * FROM products WHERE id = ? AND user_id = ?',
      [productId, userId]
    );
    if (!existing) {
      throw new Error('Product not found.');
    }

    const nextName =
      typeof updates.name === 'string' && updates.name.trim()
        ? updates.name.trim()
        : existing.name;
    const nextSku =
      typeof updates.sku === 'string' ? updates.sku.trim() : existing.sku;
    const nextPrice =
      updates.price !== undefined ? Number(updates.price) : existing.price;
    const nextStock =
      updates.stock !== undefined
        ? Math.max(0, Math.round(Number(updates.stock)))
        : existing.stock;
    const nextUnit =
      typeof updates.unit === 'string' && updates.unit.trim()
        ? updates.unit.trim()
        : existing.unit;
    const now = new Date().toISOString();

    await db.runAsync(
      `UPDATE products
       SET name = ?, sku = ?, price = ?, stock = ?, unit = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [nextName, nextSku, nextPrice, nextStock, nextUnit, now, productId, userId]
    );

    return {
      id: existing.id,
      userId,
      name: nextName,
      sku: nextSku,
      price: nextPrice,
      stock: nextStock,
      unit: nextUnit,
      createdAt: existing.created_at,
      updatedAt: now,
    };
  },

  async remove(userId: string, productId: string): Promise<void> {
    const db = await getDatabase();
    await db.runAsync('DELETE FROM products WHERE id = ? AND user_id = ?', [
      productId,
      userId,
    ]);
  },
};

function mapSite(row: SiteRow): Site {
  return {
    id: row.id,
    userId: row.user_id,
    customerId: row.customer_id,
    name: row.name,
    location: row.location ?? '',
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapSiteEntry(row: SiteEntryRow): SiteEntry {
  return {
    id: row.id,
    userId: row.user_id,
    siteId: row.site_id,
    customerId: row.customer_id ?? '',
    type: row.type === 'got' ? 'got' : 'gave',
    transactionId: row.transaction_id ?? '',
    amount: Number(row.amount),
    note: row.note ?? '',
    billUri: row.bill_uri ?? '',
    billName: row.bill_name ?? '',
    billMime: row.bill_mime ?? '',
    date: row.date,
  };
}

export const sitesRepo = {
  async listSitesByUser(userId: string): Promise<Site[]> {
    const db = await getDatabase();
    const rows = await db.getAllAsync<SiteRow>(
      'SELECT * FROM sites WHERE user_id = ? ORDER BY updated_at DESC',
      [userId]
    );
    return rows.map(mapSite);
  },

  async listEntriesByUser(userId: string, siteId?: string): Promise<SiteEntry[]> {
    const db = await getDatabase();
    const rows = siteId
      ? await db.getAllAsync<SiteEntryRow>(
          'SELECT * FROM site_entries WHERE user_id = ? AND site_id = ? ORDER BY date DESC, created_at DESC',
          [userId, siteId]
        )
      : await db.getAllAsync<SiteEntryRow>(
          'SELECT * FROM site_entries WHERE user_id = ? ORDER BY date DESC, created_at DESC',
          [userId]
        );
    return rows.map(mapSiteEntry);
  },

  async createSite(
    userId: string,
    input: {
      name: string;
      customerId?: string;
      location?: string;
      initialAmount?: number;
      note?: string;
      billUri?: string;
      billName?: string;
      billMime?: string;
      date?: string;
    }
  ): Promise<{ site: Site; initialEntry: SiteEntry | null }> {
    const db = await getDatabase();
    let cleanCustomerId = (input.customerId ?? '').trim();
    if (cleanCustomerId) {
      const customer = await partiesRepo.findById(userId, cleanCustomerId);
      if (!customer) {
        throw new Error('Selected customer not found.');
      }
      cleanCustomerId = customer.id;
    }

    const now = new Date().toISOString();
    const siteId = generateId();
    const site: Site = {
      id: siteId,
      userId,
      customerId: cleanCustomerId,
      name: input.name.trim(),
      location: (input.location ?? '').trim(),
      createdAt: now,
      updatedAt: now,
    };

    let initialEntry: SiteEntry | null = null;
    const amount = Number(input.initialAmount ?? 0);
    const hasBill = Boolean(input.billUri);

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `INSERT INTO sites (id, user_id, customer_id, name, location, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [site.id, userId, site.customerId, site.name, site.location, now, now]
      );

      if ((!Number.isNaN(amount) && amount > 0) || hasBill) {
        const entryId = generateId();
        const entryDate = input.date || now;
        const cleanAmount = !Number.isNaN(amount) && amount > 0 ? amount : 0;
        const note = (input.note ?? '').trim();
        const billUri = input.billUri ?? '';
        const billName = input.billName ?? '';
        const billMime = input.billMime ?? '';

        await db.runAsync(
          `INSERT INTO site_entries (id, user_id, site_id, customer_id, amount, note, bill_uri, bill_name, bill_mime, date, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            entryId,
            userId,
            site.id,
            cleanCustomerId,
            cleanAmount,
            note,
            billUri,
            billName,
            billMime,
            entryDate,
            now,
            now,
          ]
        );

        initialEntry = {
          id: entryId,
          userId,
          siteId: site.id,
          customerId: cleanCustomerId,
          amount: cleanAmount,
          note,
          billUri,
          billName,
          billMime,
          date: entryDate,
        };
      }
    });

    return { site, initialEntry };
  },

  async updateSite(
    userId: string,
    siteId: string,
    updates: { name?: string; customerId?: string; location?: string }
  ): Promise<Site> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<SiteRow>(
      'SELECT * FROM sites WHERE id = ? AND user_id = ?',
      [siteId, userId]
    );
    if (!existing) {
      throw new Error('Site not found.');
    }

    const nextName =
      typeof updates.name === 'string' && updates.name.trim()
        ? updates.name.trim()
        : existing.name;
    const nextCustomerId = updates.customerId ?? existing.customer_id;
    const nextLocation =
      typeof updates.location === 'string'
        ? updates.location.trim()
        : existing.location;
    const now = new Date().toISOString();

    await db.runAsync(
      `UPDATE sites
       SET name = ?, customer_id = ?, location = ?, updated_at = ?
       WHERE id = ? AND user_id = ?`,
      [nextName, nextCustomerId, nextLocation, now, siteId, userId]
    );

    return {
      id: existing.id,
      userId,
      customerId: nextCustomerId,
      name: nextName,
      location: nextLocation,
      createdAt: existing.created_at,
      updatedAt: now,
    };
  },

  async removeSite(userId: string, siteId: string): Promise<void> {
    const db = await getDatabase();
    await db.withTransactionAsync(async () => {
      const linkedRows = await db.getAllAsync<{ transaction_id: string }>(
        "SELECT transaction_id FROM site_entries WHERE site_id = ? AND user_id = ? AND transaction_id != ''",
        [siteId, userId]
      );
      for (const row of linkedRows) {
        await db.runAsync(
          'DELETE FROM transactions WHERE id = ? AND user_id = ?',
          [row.transaction_id, userId]
        );
      }
      await db.runAsync(
        'DELETE FROM site_entries WHERE site_id = ? AND user_id = ?',
        [siteId, userId]
      );
      await db.runAsync('DELETE FROM sites WHERE id = ? AND user_id = ?', [
        siteId,
        userId,
      ]);
    });
  },

  async addEntry(
    userId: string,
    input: {
      siteId: string;
      customerId?: string;
      type?: TransactionType;
      amount: number;
      paymentMethod?: PaymentMethod;
      note?: string;
      billUri?: string;
      billName?: string;
      billMime?: string;
      date?: string;
    }
  ): Promise<SiteEntry> {
    const db = await getDatabase();
    const now = new Date().toISOString();
    const entryDate = input.date || now;
    const id = generateId();
    const customerId = (input.customerId ?? '').trim();
    const entryType: TransactionType = input.type === 'got' ? 'got' : 'gave';
    const note = (input.note ?? '').trim();
    const billUri = input.billUri ?? '';
    const billName = input.billName ?? '';
    const billMime = input.billMime ?? '';
    const method = normalizePaymentMethod(input.paymentMethod);
    let txId = '';

    await db.withTransactionAsync(async () => {
      if (customerId) {
        txId = generateId();
        await db.runAsync(
          `INSERT INTO transactions (id, user_id, party_id, type, amount, payment_method, note, date, site_id, bill_uri, bill_name, bill_mime, created_at, updated_at)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            txId,
            userId,
            customerId,
            entryType,
            input.amount,
            method,
            note,
            entryDate,
            input.siteId,
            billUri,
            billName,
            billMime,
            now,
            now,
          ]
        );
        await db.runAsync(
          'UPDATE parties SET updated_at = ? WHERE id = ? AND user_id = ?',
          [now, customerId, userId]
        );
      }

      await db.runAsync(
        `INSERT INTO site_entries (id, user_id, site_id, customer_id, type, transaction_id, amount, note, bill_uri, bill_name, bill_mime, date, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          id,
          userId,
          input.siteId,
          customerId,
          entryType,
          txId,
          input.amount,
          note,
          billUri,
          billName,
          billMime,
          entryDate,
          now,
          now,
        ]
      );
      await db.runAsync(
        'UPDATE sites SET updated_at = ? WHERE id = ? AND user_id = ?',
        [now, input.siteId, userId]
      );
    });

    return {
      id,
      userId,
      siteId: input.siteId,
      customerId,
      type: entryType,
      transactionId: txId,
      amount: input.amount,
      note,
      billUri,
      billName,
      billMime,
      date: entryDate,
    };
  },

  async updateEntry(
    userId: string,
    entryId: string,
    updates: {
      customerId?: string;
      type?: TransactionType;
      amount?: number;
      note?: string;
      billUri?: string;
      billName?: string;
      billMime?: string;
      date?: string;
    }
  ): Promise<SiteEntry> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<SiteEntryRow>(
      'SELECT * FROM site_entries WHERE id = ? AND user_id = ?',
      [entryId, userId]
    );
    if (!existing) {
      throw new Error('Site entry not found.');
    }

    const nextCustomerId = updates.customerId ?? existing.customer_id ?? '';
    const nextType: TransactionType =
      updates.type ?? (existing.type === 'got' ? 'got' : 'gave');
    const nextAmount = updates.amount ?? existing.amount;
    const nextNote =
      typeof updates.note === 'string' ? updates.note.trim() : existing.note;
    const nextBillUri = updates.billUri ?? existing.bill_uri;
    const nextBillName = updates.billName ?? existing.bill_name;
    const nextBillMime = updates.billMime ?? existing.bill_mime;
    const nextDate = updates.date ?? existing.date;
    const txId = existing.transaction_id ?? '';
    const now = new Date().toISOString();

    await db.withTransactionAsync(async () => {
      await db.runAsync(
        `UPDATE site_entries
         SET customer_id = ?, type = ?, amount = ?, note = ?, bill_uri = ?, bill_name = ?, bill_mime = ?, date = ?, updated_at = ?
         WHERE id = ? AND user_id = ?`,
        [
          nextCustomerId,
          nextType,
          nextAmount,
          nextNote,
          nextBillUri,
          nextBillName,
          nextBillMime,
          nextDate,
          now,
          entryId,
          userId,
        ]
      );
      await db.runAsync(
        'UPDATE sites SET updated_at = ? WHERE id = ? AND user_id = ?',
        [now, existing.site_id, userId]
      );

      if (txId) {
        await db.runAsync(
          `UPDATE transactions
           SET party_id = COALESCE(NULLIF(?, ''), party_id), type = ?, amount = ?, note = ?, date = ?, bill_uri = ?, bill_name = ?, bill_mime = ?, updated_at = ?
           WHERE id = ? AND user_id = ?`,
          [
            nextCustomerId,
            nextType,
            nextAmount,
            nextNote,
            nextDate,
            nextBillUri,
            nextBillName,
            nextBillMime,
            now,
            txId,
            userId,
          ]
        );
        if (nextCustomerId) {
          await db.runAsync(
            'UPDATE parties SET updated_at = ? WHERE id = ? AND user_id = ?',
            [now, nextCustomerId, userId]
          );
        }
      }
    });

    return {
      id: existing.id,
      userId,
      siteId: existing.site_id,
      customerId: nextCustomerId,
      type: nextType,
      transactionId: txId,
      amount: nextAmount,
      note: nextNote,
      billUri: nextBillUri,
      billName: nextBillName,
      billMime: nextBillMime,
      date: nextDate,
    };
  },

  async removeEntry(userId: string, entryId: string): Promise<void> {
    const db = await getDatabase();
    const existing = await db.getFirstAsync<SiteEntryRow>(
      'SELECT * FROM site_entries WHERE id = ? AND user_id = ?',
      [entryId, userId]
    );
    await db.withTransactionAsync(async () => {
      if (existing?.transaction_id) {
        await db.runAsync(
          'DELETE FROM transactions WHERE id = ? AND user_id = ?',
          [existing.transaction_id, userId]
        );
      }
      await db.runAsync(
        'DELETE FROM site_entries WHERE id = ? AND user_id = ?',
        [entryId, userId]
      );
    });
  },
};
