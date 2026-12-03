import {
  partiesRepo,
  paymentsRepo,
  productsRepo,
  transactionsRepo,
} from '@/db/repositories';
import { shareOrDownloadFile } from '@/services/fileSharing';
import {
  CashbookEntry,
  CsvEntityType,
  ExportPeriod,
  Party,
  Product,
  Transaction,
  UserProfile,
} from '@/types/khatabook';
import { serializeCsv, serializeCsvSections } from '@/utils/csv';
import { formatPaymentMethod } from '@/utils/format';
import {
  computeCashbookSummary,
  computeMonthlyBreakdown,
  computePaymentMethodBreakdown,
  computeSummaryTotals,
  filterItemsByDateRange,
  getExportPeriodInfo,
  normalizePaymentMethod,
  VALID_PAYMENT_METHODS,
} from '@/utils/ledgerAnalytics';
import { buildPdfReportBytes, type PdfReportScope } from '@/utils/pdfReport';

function getDateStamp(): string {
  return new Date().toISOString().slice(0, 10);
}

export function buildCustomersCsv(
  parties: Party[],
  balanceByParty: Record<string, number>
): string {
  return serializeCsv(
    [
      'id',
      'name',
      'phone',
      'type',
      'balance',
      'created_at',
      'updated_at',
    ],
    parties.map((p) => [
      p.id,
      p.name,
      p.phone,
      p.type,
      balanceByParty[p.id] ?? 0,
      p.createdAt,
      p.updatedAt,
    ])
  );
}

export function buildTransactionsCsv(
  transactions: Transaction[],
  parties: Party[]
): string {
  const partyById: Record<string, Party> = {};
  for (const p of parties) {
    partyById[p.id] = p;
  }

  return serializeCsv(
    [
      'id',
      'party_id',
      'party_name',
      'party_phone',
      'party_type',
      'type',
      'amount',
      'payment_method',
      'note',
      'date',
    ],
    transactions.map((tx) => {
      const party = partyById[tx.partyId];
      return [
        tx.id,
        tx.partyId,
        party?.name ?? '',
        party?.phone ?? '',
        party?.type ?? 'customer',
        tx.type,
        tx.amount,
        normalizePaymentMethod(tx.paymentMethod),
        tx.note ?? '',
        tx.date,
      ];
    })
  );
}

export function buildPaymentsCsv(payments: CashbookEntry[]): string {
  return serializeCsv(
    ['id', 'type', 'amount', 'payment_mode', 'note', 'date'],
    payments.map((p) => [
      p.id,
      p.type,
      p.amount,
      normalizePaymentMethod(p.paymentMode),
      p.note ?? '',
      p.date,
    ])
  );
}

export function buildProductsCsv(products: Product[]): string {
  return serializeCsv(
    ['id', 'name', 'sku', 'price', 'stock', 'unit', 'created_at', 'updated_at'],
    products.map((p) => [
      p.id,
      p.name,
      p.sku,
      p.price,
      p.stock,
      p.unit,
      p.createdAt,
      p.updatedAt,
    ])
  );
}

export function buildCompleteAccountCsv(params: {
  user: UserProfile;
  parties: Party[];
  transactions: Transaction[];
  payments: CashbookEntry[];
  products: Product[];
}): string {
  const { user, parties, transactions, payments, products } = params;
  const { balanceByParty, summary } = computeSummaryTotals(parties, transactions);
  const cashbookSummary = computeCashbookSummary(payments);
  const partyById: Record<string, Party> = {};
  for (const p of parties) partyById[p.id] = p;

  return serializeCsvSections([
    ['MyKhata Complete Account Export'],
    ['Business', user.businessName],
    ['Owner', user.name],
    ['Mobile', user.number],
    ['Exported On', new Date().toISOString()],
    [],
    ['Summary Metric', 'Amount (INR)'],
    ['Customer Receivable', summary.youWillGet],
    ['Total Payable', summary.youWillGive],
    ['Total Paid to Suppliers', summary.totalPaidToSuppliers],
    ['Net Cashbook', cashbookSummary.netCash],
    [],
    ['CUSTOMERS & SUPPLIERS'],
    ['id', 'name', 'phone', 'type', 'balance', 'created_at', 'updated_at'],
    ...parties.map((p) => [
      p.id,
      p.name,
      p.phone,
      p.type,
      balanceByParty[p.id] ?? 0,
      p.createdAt,
      p.updatedAt,
    ]),
    [],
    ['PARTY TRANSACTIONS'],
    [
      'id',
      'party_id',
      'party_name',
      'party_phone',
      'party_type',
      'type',
      'amount',
      'payment_method',
      'note',
      'date',
    ],
    ...transactions.map((tx) => {
      const party = partyById[tx.partyId];
      return [
        tx.id,
        tx.partyId,
        party?.name ?? '',
        party?.phone ?? '',
        party?.type ?? 'customer',
        tx.type,
        tx.amount,
        normalizePaymentMethod(tx.paymentMethod),
        tx.note ?? '',
        tx.date,
      ];
    }),
    [],
    ['PAYMENTS / CASHBOOK'],
    ['id', 'type', 'amount', 'payment_mode', 'note', 'date'],
    ...payments.map((p) => [
      p.id,
      p.type,
      p.amount,
      normalizePaymentMethod(p.paymentMode),
      p.note ?? '',
      p.date,
    ]),
    [],
    ['PRODUCTS'],
    ['id', 'name', 'sku', 'price', 'stock', 'unit', 'created_at', 'updated_at'],
    ...products.map((p) => [
      p.id,
      p.name,
      p.sku,
      p.price,
      p.stock,
      p.unit,
      p.createdAt,
      p.updatedAt,
    ]),
  ]);
}

export async function exportEntityCsv(
  user: UserProfile,
  kind: CsvEntityType | 'complete'
): Promise<{ filename: string; uri: string }> {
  const [parties, transactions, payments, products] = await Promise.all([
    partiesRepo.listByUser(user.id),
    transactionsRepo.listByUser(user.id),
    paymentsRepo.listByUser(user.id),
    productsRepo.listByUser(user.id),
  ]);

  const { balanceByParty } = computeSummaryTotals(parties, transactions);
  const stamp = getDateStamp();

  let filename = `mykhata-${kind}-${stamp}.csv`;
  let csvContent = '';

  if (kind === 'customers') {
    csvContent = buildCustomersCsv(parties, balanceByParty);
  } else if (kind === 'transactions') {
    csvContent = buildTransactionsCsv(transactions, parties);
  } else if (kind === 'payments') {
    csvContent = buildPaymentsCsv(payments);
  } else if (kind === 'products') {
    csvContent = buildProductsCsv(products);
  } else {
    filename = `mykhata-complete-data-${stamp}.csv`;
    csvContent = buildCompleteAccountCsv({
      user,
      parties,
      transactions,
      payments,
      products,
    });
  }

  const uri = await shareOrDownloadFile({
    filename,
    content: csvContent,
    mimeType: 'text/csv',
    uti: 'public.comma-separated-values-text',
  });

  return { filename, uri };
}

export async function exportReportFile(
  user: UserProfile,
  format: 'pdf' | 'csv',
  period: ExportPeriod,
  scope: PdfReportScope = 'all'
): Promise<{ filename: string; uri: string }> {
  const [parties, allTransactions, allPayments] = await Promise.all([
    partiesRepo.listByUser(user.id),
    transactionsRepo.listByUser(user.id),
    paymentsRepo.listByUser(user.id),
  ]);

  const range = getExportPeriodInfo(period);
  const transactions = filterItemsByDateRange(
    allTransactions,
    range.start,
    range.end
  );
  const cashbookEntries = filterItemsByDateRange(
    allPayments,
    range.start,
    range.end
  );

  const { summary } = computeSummaryTotals(parties, transactions);
  const cashbookSummary = computeCashbookSummary(cashbookEntries);
  const partyMethodBreakdown = computePaymentMethodBreakdown(
    parties,
    transactions,
    []
  );
  const partyMonthlyBreakdown = computeMonthlyBreakdown(
    parties,
    transactions,
    []
  );
  const cashbookMethodBreakdown = computePaymentMethodBreakdown(
    [],
    [],
    cashbookEntries
  );
  const cashbookMonthlyBreakdown = computeMonthlyBreakdown(
    [],
    [],
    cashbookEntries
  );

  const stamp = getDateStamp();
  const filePrefix =
    scope === 'parties'
      ? 'mykhata-parties-report'
      : scope === 'cashbook'
        ? 'mykhata-cashbook-report'
        : 'mykhata-report';

  if (format === 'pdf') {
    const filename = `${filePrefix}-${range.period}-${stamp}.pdf`;
    const pdfBytes = buildPdfReportBytes({
      user,
      periodLabel: range.label,
      scope,
      summary,
      cashbookSummary,
      paymentMethodBreakdown: partyMethodBreakdown,
      monthlyBreakdown: partyMonthlyBreakdown,
      cashbookPaymentMethodBreakdown: cashbookMethodBreakdown,
      cashbookMonthlyBreakdown,
      parties,
      transactions,
      cashbookEntries,
    });

    const uri = await shareOrDownloadFile({
      filename,
      content: pdfBytes,
      mimeType: 'application/pdf',
      uti: 'com.adobe.pdf',
      previewOnMobile: true,
    });

    return { filename, uri };
  }

  const partyById: Record<string, Party> = {};
  for (const p of parties) partyById[p.id] = p;

  const includeParties = scope === 'parties' || scope === 'all';
  const includeCashbook = scope === 'cashbook' || scope === 'all';

  const sections: (string | number)[][] = [
    [
      scope === 'parties'
        ? 'MyKhata Parties Report'
        : scope === 'cashbook'
          ? 'MyKhata Cashbook Report'
          : 'MyKhata Business Report (Parties & Cashbook Separated)',
    ],
    ['Report Period', range.label],
    ['Business', user.businessName],
    ['Owner', user.name],
    ['Mobile', user.number],
    ['Generated On', stamp],
  ];

  if (includeParties) {
    sections.push(
      [],
      ['PARTIES SUMMARY', 'Amount (INR)'],
      ['Customer Receivable', summary.youWillGet],
      ['Total Payable', summary.youWillGive],
      ['Total Paid to Suppliers', summary.totalPaidToSuppliers],
      [],
      ['Parties Month-wise Breakdown'],
      ['Month', 'Received', 'Paid', 'Customer Credit Given'],
      ...partyMonthlyBreakdown.map((m) => [
        m.label,
        m.received,
        m.paid,
        m.customerCredit,
      ]),
      [],
      ['Parties Payment Method Breakdown'],
      ['Method', 'Received', 'Paid', 'Credit Given'],
      ...VALID_PAYMENT_METHODS.map((method) => [
        formatPaymentMethod(method),
        partyMethodBreakdown.received[method] ?? 0,
        partyMethodBreakdown.paid[method] ?? 0,
        partyMethodBreakdown.creditGiven[method] ?? 0,
      ]),
      [],
      ['Party Transactions'],
      [
        'Date',
        'Party',
        'Party Type',
        'Entry Type',
        'Payment Method',
        'Amount',
        'Note',
      ],
      ...transactions.map((tx) => {
        const party = partyById[tx.partyId];
        const actionLabel =
          party?.type === 'supplier'
            ? 'You Paid'
            : tx.type === 'gave'
              ? 'You Gave'
              : 'You Got';
        return [
          tx.date.slice(0, 10),
          party?.name ?? 'Unknown',
          party?.type ?? 'customer',
          actionLabel,
          formatPaymentMethod(tx.paymentMethod),
          tx.amount,
          tx.note ?? '',
        ];
      })
    );
  }

  if (includeCashbook) {
    sections.push(
      [],
      ['CASHBOOK SUMMARY', 'Amount (INR)'],
      ['Cashbook Total In', cashbookSummary.totalIn],
      ['Cashbook Total Out', cashbookSummary.totalOut],
      ['Net Cash in Hand', cashbookSummary.netCash],
      [],
      ['Cashbook Month-wise Breakdown'],
      ['Month', 'Cash In', 'Cash Out', 'Net Cash'],
      ...cashbookMonthlyBreakdown.map((m) => [
        m.label,
        m.received,
        m.paid,
        m.received - m.paid,
      ]),
      [],
      ['Cashbook Payment Method Breakdown'],
      ['Method', 'Cash In', 'Cash Out'],
      ...VALID_PAYMENT_METHODS.map((method) => [
        formatPaymentMethod(method),
        cashbookMethodBreakdown.received[method] ?? 0,
        cashbookMethodBreakdown.paid[method] ?? 0,
      ]),
      [],
      ['Cashbook Entries'],
      ['Date', 'Type', 'Payment Method', 'Amount', 'Note'],
      ...cashbookEntries.map((entry) => [
        entry.date.slice(0, 10),
        entry.type === 'in' ? 'Cash In' : 'Cash Out',
        formatPaymentMethod(entry.paymentMode),
        entry.amount,
        entry.note ?? '',
      ])
    );
  }

  const filename = `${filePrefix}-${range.period}-${stamp}.csv`;
  const csvContent = serializeCsvSections(sections);

  const uri = await shareOrDownloadFile({
    filename,
    content: csvContent,
    mimeType: 'text/csv',
    uti: 'public.comma-separated-values-text',
  });

  return { filename, uri };
}
