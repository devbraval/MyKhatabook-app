import { store } from '../storage/store.js';
import { AppError } from '../utils/ExpressError.js';
import { normalizePaymentMethod } from '../utils/ledgerSummary.js';
import { successResponse } from '../utils/responseHandler.js';

export const listTransactionsController = async (req, res) => {
  const partyId = req.query.partyId ? String(req.query.partyId) : undefined;
  const transactions = await store.listTransactionsByUser(req.user.id, partyId);
  return successResponse(res, 200, 'Transactions fetched', { transactions });
};

export const createTransactionController = async (req, res) => {
  const { partyId, type, amount, paymentMethod, note, date } = req.body ?? {};
  const numericAmount = Number(amount);

  if (!partyId) {
    throw new AppError('Party ID is required.', 400);
  }
  if (Number.isNaN(numericAmount) || numericAmount <= 0) {
    throw new AppError('Amount must be greater than 0.', 400);
  }

  const party = await store.findPartyById(req.user.id, partyId);
  if (!party) {
    throw new AppError('Party not found.', 404);
  }

  if (party.type === 'supplier') {
    if (type !== 'gave') {
      throw new AppError(
        "Suppliers only support 'You Paid' (gave) payment entries.",
        400
      );
    }
  } else if (type !== 'gave' && type !== 'got') {
    throw new AppError("Transaction type must be 'gave' or 'got'.", 400);
  }

  const transaction = await store.createTransaction({
    userId: req.user.id,
    partyId: party.id,
    type,
    amount: numericAmount,
    paymentMethod: normalizePaymentMethod(paymentMethod),
    note: typeof note === 'string' ? note.trim() : '',
    date,
  });

  return successResponse(res, 201, 'Transaction saved', { transaction });
};

export const updateTransactionController = async (req, res) => {
  const existing = await store.findTransactionById(req.user.id, req.params.id);
  if (!existing) {
    throw new AppError('Transaction not found.', 404);
  }

  const party = await store.findPartyById(req.user.id, existing.partyId);
  const { type, amount, paymentMethod, note, date } = req.body ?? {};
  const updates = {};

  if (type !== undefined) {
    if (party?.type === 'supplier' && type !== 'gave') {
      throw new AppError(
        "Suppliers only support 'You Paid' (gave) payment entries.",
        400
      );
    }
    if (type !== 'gave' && type !== 'got') {
      throw new AppError("Transaction type must be 'gave' or 'got'.", 400);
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

  if (paymentMethod !== undefined) {
    updates.paymentMethod = normalizePaymentMethod(paymentMethod);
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

  const transaction = await store.updateTransaction(
    req.user.id,
    req.params.id,
    updates
  );

  return successResponse(res, 200, 'Transaction updated', { transaction });
};

export const deleteTransactionController = async (req, res) => {
  const deleted = await store.deleteTransaction(req.user.id, req.params.id);
  if (!deleted) {
    throw new AppError('Transaction not found.', 404);
  }
  return successResponse(res, 200, 'Transaction deleted');
};
