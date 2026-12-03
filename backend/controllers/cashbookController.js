import { store } from '../storage/store.js';
import { AppError } from '../utils/ExpressError.js';
import {
  computeCashbookSummary,
  normalizePaymentMethod,
} from '../utils/ledgerSummary.js';
import { successResponse } from '../utils/responseHandler.js';

export const listCashbookController = async (req, res) => {
  const entries = await store.listCashbookByUser(req.user.id);
  const summary = computeCashbookSummary(entries);
  return successResponse(res, 200, 'Cashbook fetched', { entries, summary });
};

export const createCashbookController = async (req, res) => {
  const { type, amount, note, paymentMode, date } = req.body ?? {};
  const numericAmount = Number(amount);

  if (type !== 'in' && type !== 'out') {
    throw new AppError("Cashbook type must be 'in' or 'out'.", 400);
  }
  if (Number.isNaN(numericAmount) || numericAmount <= 0) {
    throw new AppError('Amount must be greater than 0.', 400);
  }

  const entry = await store.createCashbookEntry({
    userId: req.user.id,
    type,
    amount: numericAmount,
    note: typeof note === 'string' ? note.trim() : '',
    paymentMode: normalizePaymentMethod(paymentMode),
    date,
  });

  return successResponse(res, 201, 'Cashbook entry saved', { entry });
};

export const updateCashbookController = async (req, res) => {
  const { type, amount, note, paymentMode, date } = req.body ?? {};
  const updates = {};

  if (type !== undefined) {
    if (type !== 'in' && type !== 'out') {
      throw new AppError("Cashbook type must be 'in' or 'out'.", 400);
    }
    updates.type = type;
  }

  if (amount !== undefined) {
    const numericAmount = Number(amount);
    if (Number.isNaN(numericAmount) || numericAmount <= 0) {
      throw new AppError('Amount must be greater than 0.', 400);
    }
    updates.amount = numericAmount;
  }

  if (paymentMode !== undefined) {
    updates.paymentMode = normalizePaymentMethod(paymentMode);
  }

  if (typeof note === 'string') {
    updates.note = note.trim();
  }

  if (typeof date === 'string' && date.trim()) {
    updates.date = date;
  }

  if (Object.keys(updates).length === 0) {
    throw new AppError('No valid fields provided for update.', 400);
  }

  const entry = await store.updateCashbookEntry(
    req.user.id,
    req.params.id,
    updates
  );
  if (!entry) {
    throw new AppError('Cashbook entry not found.', 404);
  }

  return successResponse(res, 200, 'Cashbook entry updated', { entry });
};

export const deleteCashbookController = async (req, res) => {
  const deleted = await store.deleteCashbookEntry(req.user.id, req.params.id);
  if (!deleted) {
    throw new AppError('Cashbook entry not found.', 404);
  }
  return successResponse(res, 200, 'Cashbook entry deleted');
};
