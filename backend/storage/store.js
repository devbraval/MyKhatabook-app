import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import mongoose from 'mongoose';

import { isDatabaseConnected } from '../config/db.js';
import CashbookEntry from '../models/CashbookEntry.js';
import Party from '../models/Party.js';
import Transaction from '../models/Transaction.js';
import User from '../models/User.js';

const EMPTY_DATA = {
  users: [],
  parties: [],
  transactions: [],
  cashbookEntries: [],
};

function getFileDbPath() {
  return (
    process.env.FILE_DB_PATH ||
    path.join(process.cwd(), 'data', 'store.json')
  );
}

function readFileStore() {
  const filePath = getFileDbPath();
  if (!fs.existsSync(filePath)) {
    return structuredClone(EMPTY_DATA);
  }
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return {
      users: Array.isArray(parsed.users) ? parsed.users : [],
      parties: Array.isArray(parsed.parties) ? parsed.parties : [],
      transactions: Array.isArray(parsed.transactions) ? parsed.transactions : [],
      cashbookEntries: Array.isArray(parsed.cashbookEntries)
        ? parsed.cashbookEntries
        : [],
    };
  } catch {
    return structuredClone(EMPTY_DATA);
  }
}

function writeFileStore(data) {
  const filePath = getFileDbPath();
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function normalizeDoc(doc) {
  if (!doc) return null;
  const plain = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  const id = (plain._id ?? plain.id)?.toString();
  const normalized = {
    ...plain,
    id,
  };
  delete normalized._id;
  delete normalized.__v;
  if (normalized.userId !== undefined) {
    normalized.userId = normalized.userId.toString();
  }
  if (normalized.partyId !== undefined) {
    normalized.partyId = normalized.partyId.toString();
  }
  if (normalized.date instanceof Date) {
    normalized.date = normalized.date.toISOString();
  }
  if (normalized.createdAt instanceof Date) {
    normalized.createdAt = normalized.createdAt.toISOString();
  }
  if (normalized.updatedAt instanceof Date) {
    normalized.updatedAt = normalized.updatedAt.toISOString();
  }
  return normalized;
}

export const store = {
  async findUserByNumber(number) {
    if (isDatabaseConnected()) {
      const doc = await User.findOne({ number });
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    return db.users.find((u) => u.number === number) ?? null;
  },

  async findUserById(id) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await User.findById(id);
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    return db.users.find((u) => u.id === id) ?? null;
  },

  async createUser({ name, businessName, number, password }) {
    if (isDatabaseConnected()) {
      const doc = await User.create({ name, businessName, number, password });
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    const now = new Date().toISOString();
    const user = {
      id: crypto.randomUUID(),
      name,
      businessName,
      number,
      password,
      createdAt: now,
      updatedAt: now,
    };
    db.users.push(user);
    writeFileStore(db);
    return user;
  },

  async updateUser(id, updates) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(id)) return null;
      const doc = await User.findByIdAndUpdate(id, updates, {
        new: true,
        runValidators: true,
      });
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    const idx = db.users.findIndex((u) => u.id === id);
    if (idx === -1) return null;
    db.users[idx] = {
      ...db.users[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeFileStore(db);
    return db.users[idx];
  },

  async listPartiesByUser(userId) {
    if (isDatabaseConnected()) {
      const docs = await Party.find({ userId }).sort({ updatedAt: -1 });
      return docs.map(normalizeDoc);
    }
    const db = readFileStore();
    return db.parties
      .filter((p) => p.userId === userId)
      .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt));
  },

  async findPartyById(userId, partyId) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(partyId)) return null;
      const doc = await Party.findOne({ _id: partyId, userId });
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    return (
      db.parties.find((p) => p.id === partyId && p.userId === userId) ?? null
    );
  },

  async createParty({ userId, name, phone, type }) {
    if (isDatabaseConnected()) {
      const doc = await Party.create({ userId, name, phone, type });
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    const now = new Date().toISOString();
    const party = {
      id: crypto.randomUUID(),
      userId,
      name,
      phone,
      type,
      createdAt: now,
      updatedAt: now,
    };
    db.parties.unshift(party);
    writeFileStore(db);
    return party;
  },

  async updateParty(userId, partyId, updates) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(partyId)) return null;
      const doc = await Party.findOneAndUpdate(
        { _id: partyId, userId },
        updates,
        { new: true, runValidators: true }
      );
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    const idx = db.parties.findIndex(
      (p) => p.id === partyId && p.userId === userId
    );
    if (idx === -1) return null;
    db.parties[idx] = {
      ...db.parties[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeFileStore(db);
    return db.parties[idx];
  },

  async deleteParty(userId, partyId) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(partyId)) return false;
      const deleted = await Party.findOneAndDelete({ _id: partyId, userId });
      if (!deleted) return false;
      await Transaction.deleteMany({ partyId, userId });
      return true;
    }
    const db = readFileStore();
    const exists = db.parties.some(
      (p) => p.id === partyId && p.userId === userId
    );
    if (!exists) return false;
    db.parties = db.parties.filter(
      (p) => !(p.id === partyId && p.userId === userId)
    );
    db.transactions = db.transactions.filter(
      (t) => !(t.partyId === partyId && t.userId === userId)
    );
    writeFileStore(db);
    return true;
  },

  async listTransactionsByUser(userId, partyId) {
    if (isDatabaseConnected()) {
      const filter = { userId };
      if (partyId) {
        if (!mongoose.isValidObjectId(partyId)) return [];
        filter.partyId = partyId;
      }
      const docs = await Transaction.find(filter).sort({ date: -1, createdAt: -1 });
      return docs.map(normalizeDoc);
    }
    const db = readFileStore();
    return db.transactions
      .filter((t) => t.userId === userId && (!partyId || t.partyId === partyId))
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  async createTransaction({
    userId,
    partyId,
    type,
    amount,
    paymentMethod = 'cash',
    note,
    date,
  }) {
    const txDate = date || new Date().toISOString();
    if (isDatabaseConnected()) {
      const doc = await Transaction.create({
        userId,
        partyId,
        type,
        amount,
        paymentMethod,
        note,
        date: txDate,
      });
      await Party.findOneAndUpdate(
        { _id: partyId, userId },
        { updatedAt: new Date() }
      );
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    const now = new Date().toISOString();
    const tx = {
      id: crypto.randomUUID(),
      userId,
      partyId,
      type,
      amount,
      paymentMethod,
      note,
      date: txDate,
      createdAt: now,
      updatedAt: now,
    };
    db.transactions.unshift(tx);
    db.parties = db.parties.map((p) =>
      p.id === partyId && p.userId === userId ? { ...p, updatedAt: now } : p
    );
    writeFileStore(db);
    return tx;
  },

  async findTransactionById(userId, transactionId) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(transactionId)) return null;
      const doc = await Transaction.findOne({ _id: transactionId, userId });
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    return (
      db.transactions.find(
        (t) => t.id === transactionId && t.userId === userId
      ) ?? null
    );
  },

  async updateTransaction(userId, transactionId, updates) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(transactionId)) return null;
      const doc = await Transaction.findOneAndUpdate(
        { _id: transactionId, userId },
        updates,
        { new: true, runValidators: true }
      );
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    const idx = db.transactions.findIndex(
      (t) => t.id === transactionId && t.userId === userId
    );
    if (idx === -1) return null;
    const now = new Date().toISOString();
    db.transactions[idx] = {
      ...db.transactions[idx],
      ...updates,
      updatedAt: now,
    };
    writeFileStore(db);
    return db.transactions[idx];
  },

  async deleteTransaction(userId, transactionId) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(transactionId)) return false;
      const deleted = await Transaction.findOneAndDelete({
        _id: transactionId,
        userId,
      });
      return Boolean(deleted);
    }
    const db = readFileStore();
    const before = db.transactions.length;
    db.transactions = db.transactions.filter(
      (t) => !(t.id === transactionId && t.userId === userId)
    );
    if (db.transactions.length === before) return false;
    writeFileStore(db);
    return true;
  },

  async listCashbookByUser(userId) {
    if (isDatabaseConnected()) {
      const docs = await CashbookEntry.find({ userId }).sort({
        date: -1,
        createdAt: -1,
      });
      return docs.map(normalizeDoc);
    }
    const db = readFileStore();
    return db.cashbookEntries
      .filter((c) => c.userId === userId)
      .sort((a, b) => new Date(b.date) - new Date(a.date));
  },

  async createCashbookEntry({ userId, type, amount, note, paymentMode, date }) {
    const entryDate = date || new Date().toISOString();
    if (isDatabaseConnected()) {
      const doc = await CashbookEntry.create({
        userId,
        type,
        amount,
        note,
        paymentMode,
        date: entryDate,
      });
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    const now = new Date().toISOString();
    const entry = {
      id: crypto.randomUUID(),
      userId,
      type,
      amount,
      note,
      paymentMode,
      date: entryDate,
      createdAt: now,
      updatedAt: now,
    };
    db.cashbookEntries.unshift(entry);
    writeFileStore(db);
    return entry;
  },

  async updateCashbookEntry(userId, entryId, updates) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(entryId)) return null;
      const doc = await CashbookEntry.findOneAndUpdate(
        { _id: entryId, userId },
        updates,
        { new: true, runValidators: true }
      );
      return normalizeDoc(doc);
    }
    const db = readFileStore();
    const idx = db.cashbookEntries.findIndex(
      (c) => c.id === entryId && c.userId === userId
    );
    if (idx === -1) return null;
    db.cashbookEntries[idx] = {
      ...db.cashbookEntries[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    writeFileStore(db);
    return db.cashbookEntries[idx];
  },

  async deleteCashbookEntry(userId, entryId) {
    if (isDatabaseConnected()) {
      if (!mongoose.isValidObjectId(entryId)) return false;
      const deleted = await CashbookEntry.findOneAndDelete({
        _id: entryId,
        userId,
      });
      return Boolean(deleted);
    }
    const db = readFileStore();
    const before = db.cashbookEntries.length;
    db.cashbookEntries = db.cashbookEntries.filter(
      (c) => !(c.id === entryId && c.userId === userId)
    );
    if (db.cashbookEntries.length === before) return false;
    writeFileStore(db);
    return true;
  },
};
