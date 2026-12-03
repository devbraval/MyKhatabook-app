import { store } from '../storage/store.js';
import { AppError } from '../utils/ExpressError.js';
import {
  computeBalances,
  computeCashbookSummary,
  computeMonthlyBreakdown,
  computePaymentMethodBreakdown,
  EXPORT_PERIODS,
  filterItemsByDateRange,
  getPeriodRange,
} from '../utils/ledgerSummary.js';
import { buildExcelCsvReport, buildPdfReport } from '../utils/reportExport.js';
import { successResponse } from '../utils/responseHandler.js';

async function loadReportContext(userId, period = 'all') {
  const [parties, allTransactions, allCashbook] = await Promise.all([
    store.listPartiesByUser(userId),
    store.listTransactionsByUser(userId),
    store.listCashbookByUser(userId),
  ]);

  const range = getPeriodRange(period);
  const transactions = filterItemsByDateRange(
    allTransactions,
    range.start,
    range.end
  );
  const cashbookEntries = filterItemsByDateRange(
    allCashbook,
    range.start,
    range.end
  );

  const { balanceByParty, summary } = computeBalances(parties, transactions);
  const cashbookSummary = computeCashbookSummary(cashbookEntries);
  const paymentMethodBreakdown = computePaymentMethodBreakdown(
    parties,
    transactions,
    cashbookEntries
  );
  const monthlyBreakdown = computeMonthlyBreakdown(
    parties,
    transactions,
    cashbookEntries
  );

  return {
    period: range.period,
    periodLabel: range.label,
    parties,
    transactions,
    cashbookEntries,
    balanceByParty,
    summary,
    cashbookSummary,
    paymentMethodBreakdown,
    monthlyBreakdown,
  };
}

export const getReportSummaryController = async (req, res) => {
  const {
    parties,
    transactions,
    cashbookEntries,
    balanceByParty,
    summary,
    cashbookSummary,
    paymentMethodBreakdown,
    monthlyBreakdown,
  } = await loadReportContext(req.user.id, 'all');

  const pendingReceivables = parties
    .filter((party) => party.type !== 'supplier')
    .map((party) => ({
      ...party,
      balance: balanceByParty[party.id] ?? 0,
    }))
    .filter((p) => p.balance > 0)
    .sort((a, b) => b.balance - a.balance);

  return successResponse(res, 200, 'Report summary fetched', {
    summary,
    cashbookSummary,
    paymentMethodBreakdown,
    monthlyBreakdown,
    counts: {
      parties: parties.length,
      transactions: transactions.length,
      cashbookEntries: cashbookEntries.length,
    },
    pendingReceivables,
    recentTransactions: transactions.slice(0, 10),
  });
};

export const exportReportController = async (req, res) => {
  const format = String(req.query.format || 'excel').toLowerCase();
  const requestedPeriod = String(req.query.period || 'all').toLowerCase();

  if (!EXPORT_PERIODS.includes(requestedPeriod)) {
    throw new AppError(
      "Unsupported period. Use 'today', 'weekly', 'monthly', or 'yearly'.",
      400
    );
  }

  const data = await loadReportContext(req.user.id, requestedPeriod);
  const dateStamp = new Date().toISOString().slice(0, 10);

  if (format === 'pdf') {
    const pdfBuffer = buildPdfReport({
      user: req.user,
      ...data,
    });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="khatabook-report-${data.period}-${dateStamp}.pdf"`
    );
    return res.status(200).send(pdfBuffer);
  }

  if (format === 'excel' || format === 'csv') {
    const csvBuffer = buildExcelCsvReport({
      user: req.user,
      ...data,
    });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="khatabook-report-${data.period}-${dateStamp}.csv"`
    );
    return res.status(200).send(csvBuffer);
  }

  throw new AppError("Unsupported export format. Use 'pdf' or 'excel'.", 400);
};
