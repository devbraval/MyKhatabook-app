import { store } from '../storage/store.js';
import { AppError } from '../utils/ExpressError.js';
import {
  computeBalances,
  normalizePaymentMethod,
} from '../utils/ledgerSummary.js';
import { successResponse } from '../utils/responseHandler.js';

export const listPartiesController = async (req, res) => {
  const [parties, transactions] = await Promise.all([
    store.listPartiesByUser(req.user.id),
    store.listTransactionsByUser(req.user.id),
  ]);

  const { balanceByParty, summary } = computeBalances(parties, transactions);
  const enrichedParties = parties.map((party) => ({
    ...party,
    balance: balanceByParty[party.id] ?? 0,
  }));

  return successResponse(res, 200, 'Parties fetched', {
    parties: enrichedParties,
    summary,
  });
};

export const createPartyController = async (req, res) => {
  const { name, phone, type, openingBalance, openingType, paymentMethod } =
    req.body ?? {};
  const cleanedPhone = String(phone ?? '').replace(/\D/g, '');

  if (!name?.trim()) {
    throw new AppError('Party name is required.', 400);
  }
  if (cleanedPhone.length < 10) {
    throw new AppError('Please enter a valid 10-digit mobile number.', 400);
  }
  const partyType = type === 'supplier' ? 'supplier' : 'customer';

  const party = await store.createParty({
    userId: req.user.id,
    name: name.trim(),
    phone: cleanedPhone,
    type: partyType,
  });

  let openingTransaction = null;
  const parsedOpening = Number(openingBalance);
  if (
    openingBalance !== undefined &&
    openingBalance !== '' &&
    !Number.isNaN(parsedOpening) &&
    parsedOpening > 0
  ) {
    const txType =
      partyType === 'supplier'
        ? 'gave'
        : openingType === 'got' || openingType === 'gave'
          ? openingType
          : 'gave';

    openingTransaction = await store.createTransaction({
      userId: req.user.id,
      partyId: party.id,
      type: txType,
      amount: parsedOpening,
      paymentMethod: normalizePaymentMethod(paymentMethod),
      note: partyType === 'supplier' ? 'Opening payment' : 'Opening balance',
    });
  }

  return successResponse(res, 201, 'Party created', {
    party,
    openingTransaction,
  });
};

export const getPartyDetailController = async (req, res) => {
  const party = await store.findPartyById(req.user.id, req.params.id);
  if (!party) {
    throw new AppError('Party not found.', 404);
  }

  const transactions = await store.listTransactionsByUser(req.user.id, party.id);
  const { balanceByParty } = computeBalances([party], transactions);

  return successResponse(res, 200, 'Party ledger fetched', {
    party,
    balance: balanceByParty[party.id] ?? 0,
    transactions,
  });
};

export const updatePartyController = async (req, res) => {
  const { name, phone, type } = req.body ?? {};
  const updates = {};
  if (typeof name === 'string' && name.trim()) updates.name = name.trim();
  if (phone !== undefined) {
    const cleanedPhone = String(phone).replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      throw new AppError('Please enter a valid 10-digit mobile number.', 400);
    }
    updates.phone = cleanedPhone;
  }
  if (type === 'customer' || type === 'supplier') updates.type = type;

  const updated = await store.updateParty(req.user.id, req.params.id, updates);
  if (!updated) {
    throw new AppError('Party not found.', 404);
  }

  return successResponse(res, 200, 'Party updated', { party: updated });
};

export const deletePartyController = async (req, res) => {
  const deleted = await store.deleteParty(req.user.id, req.params.id);
  if (!deleted) {
    throw new AppError('Party not found.', 404);
  }
  return successResponse(res, 200, 'Party deleted');
};
