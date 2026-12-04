import {
  partiesRepo,
  paymentsRepo,
  productsRepo,
  sitesRepo,
  transactionsRepo,
} from '@/db/repositories';
import { shareOrDownloadFile } from '@/services/fileSharing';
import {
  CashbookEntry,
  CsvEntityType,
  ExportPeriod,
  Party,
  Product,
  ReportFilterSpec,
  Site,
  SiteEntry,
  Transaction,
  UserProfile,
} from '@/types/khatabook';
import { serializeCsv, serializeCsvSections } from '@/utils/csv';
import { formatPaymentMethod } from '@/utils/format';
import {
  buildScopedReportData,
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
  parties: Party[],
  sites: Site[] = [],
  attachmentPathsByUri: Record<string, string> = {}
): string {
  const partyById: Record<string, Party> = {};
  for (const p of parties) {
    partyById[p.id] = p;
  }
  const siteById: Record<string, Site> = {};
  for (const s of sites) {
    siteById[s.id] = s;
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
      'site_id',
      'site_name',
      'bill_uri',
      'bill_name',
      'bill_mime',
      'attachment_path',
    ],
    transactions.map((tx) => {
      const party = partyById[tx.partyId];
      const billUri = tx.billUri ?? '';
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
        tx.siteId ?? '',
        tx.siteId ? siteById[tx.siteId]?.name ?? '' : '',
        billUri,
        tx.billName ?? '',
        tx.billMime ?? '',
        billUri ? attachmentPathsByUri[billUri] ?? '' : '',
      ];
    })
  );
}

export function buildSitesCsv(sites: Site[], parties: Party[]): string {
  const partyById: Record<string, Party> = {};
  for (const p of parties) {
    partyById[p.id] = p;
  }

  return serializeCsv(
    [
      'id',
      'customer_id',
      'customer_name',
      'customer_phone',
      'name',
      'location',
      'created_at',
      'updated_at',
    ],
    sites.map((s) => {
      const customer = s.customerId ? partyById[s.customerId] : undefined;
      return [
        s.id,
        s.customerId ?? '',
        customer?.name ?? '',
        customer?.phone ?? '',
        s.name,
        s.location ?? '',
        s.createdAt,
        s.updatedAt,
      ];
    })
  );
}

export function buildSiteEntriesCsv(
  siteEntries: SiteEntry[],
  sites: Site[],
  parties: Party[],
  attachmentPathsByUri: Record<string, string> = {}
): string {
  const siteById: Record<string, Site> = {};
  for (const s of sites) siteById[s.id] = s;
  const partyById: Record<string, Party> = {};
  for (const p of parties) partyById[p.id] = p;

  return serializeCsv(
    [
      'id',
      'site_id',
      'site_name',
      'customer_id',
      'customer_name',
      'customer_phone',
      'type',
      'transaction_id',
      'amount',
      'note',
      'bill_uri',
      'bill_name',
      'bill_mime',
      'attachment_path',
      'date',
    ],
    siteEntries.map((entry) => {
      const site = siteById[entry.siteId];
      const customer = entry.customerId ? partyById[entry.customerId] : undefined;
      const billUri = entry.billUri ?? '';
      return [
        entry.id,
        entry.siteId,
        site?.name ?? '',
        entry.customerId ?? '',
        customer?.name ?? '',
        customer?.phone ?? '',
        entry.type === 'got' ? 'got' : 'gave',
        entry.transactionId ?? '',
        entry.amount,
        entry.note ?? '',
        billUri,
        entry.billName ?? '',
        entry.billMime ?? '',
        billUri ? attachmentPathsByUri[billUri] ?? '' : '',
        entry.date,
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
  sites?: Site[];
  siteEntries?: SiteEntry[];
}): string {
  const {
    user,
    parties,
    transactions,
    payments,
    products,
    sites = [],
    siteEntries = [],
  } = params;
  const { balanceByParty, summary } = computeSummaryTotals(parties, transactions);
  const cashbookSummary = computeCashbookSummary(payments);
  const partyById: Record<string, Party> = {};
  for (const p of parties) partyById[p.id] = p;
  const siteById: Record<string, Site> = {};
  for (const s of sites) siteById[s.id] = s;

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
    ['Builder Sites Count', sites.length],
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
    ['BUILDER SITES'],
    [
      'id',
      'customer_id',
      'customer_name',
      'customer_phone',
      'name',
      'location',
      'created_at',
      'updated_at',
    ],
    ...sites.map((s) => {
      const cust = s.customerId ? partyById[s.customerId] : undefined;
      return [
        s.id,
        s.customerId ?? '',
        cust?.name ?? '',
        cust?.phone ?? '',
        s.name,
        s.location ?? '',
        s.createdAt,
        s.updatedAt,
      ];
    }),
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
      'site_id',
      'site_name',
      'bill_uri',
      'bill_name',
      'bill_mime',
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
        tx.siteId ?? '',
        tx.siteId ? siteById[tx.siteId]?.name ?? '' : '',
        tx.billUri ?? '',
        tx.billName ?? '',
        tx.billMime ?? '',
      ];
    }),
    [],
    ['SITE BILLS'],
    [
      'id',
      'site_id',
      'site_name',
      'customer_id',
      'customer_name',
      'customer_phone',
      'type',
      'transaction_id',
      'amount',
      'note',
      'bill_uri',
      'bill_name',
      'bill_mime',
      'date',
    ],
    ...siteEntries.map((entry) => {
      const cust = entry.customerId ? partyById[entry.customerId] : undefined;
      return [
        entry.id,
        entry.siteId,
        siteById[entry.siteId]?.name ?? '',
        entry.customerId ?? '',
        cust?.name ?? '',
        cust?.phone ?? '',
        entry.type === 'got' ? 'got' : 'gave',
        entry.transactionId ?? '',
        entry.amount,
        entry.note ?? '',
        entry.billUri ?? '',
        entry.billName ?? '',
        entry.billMime ?? '',
        entry.date,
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
  const [parties, transactions, payments, products, sites, siteEntries] =
    await Promise.all([
      partiesRepo.listByUser(user.id),
      transactionsRepo.listByUser(user.id),
      paymentsRepo.listByUser(user.id),
      productsRepo.listByUser(user.id),
      sitesRepo.listSitesByUser(user.id),
      sitesRepo.listEntriesByUser(user.id),
    ]);

  const { balanceByParty } = computeSummaryTotals(parties, transactions);
  const stamp = getDateStamp();

  let filename = `mykhata-${kind}-${stamp}.csv`;
  let csvContent = '';

  if (kind === 'customers') {
    csvContent = buildCustomersCsv(parties, balanceByParty);
  } else if (kind === 'transactions') {
    csvContent = buildTransactionsCsv(transactions, parties, sites);
  } else if (kind === 'payments') {
    csvContent = buildPaymentsCsv(payments);
  } else if (kind === 'products') {
    csvContent = buildProductsCsv(products);
  } else if (kind === 'sites') {
    csvContent = buildSitesCsv(sites, parties);
  } else if (kind === 'site_entries') {
    csvContent = buildSiteEntriesCsv(siteEntries, sites, parties);
  } else {
    filename = `mykhata-complete-data-${stamp}.csv`;
    csvContent = buildCompleteAccountCsv({
      user,
      parties,
      transactions,
      payments,
      products,
      sites,
      siteEntries,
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
  scopeOrFilter: PdfReportScope | ReportFilterSpec = { scope: 'all' }
): Promise<{ filename: string; uri: string }> {
  const [parties, allTransactions, allPayments, allSites, allSiteEntries] =
    await Promise.all([
      partiesRepo.listByUser(user.id),
      transactionsRepo.listByUser(user.id),
      paymentsRepo.listByUser(user.id),
      sitesRepo.listSitesByUser(user.id),
      sitesRepo.listEntriesByUser(user.id),
    ]);

  const range = getExportPeriodInfo(period);
  const periodTransactions = filterItemsByDateRange(
    allTransactions,
    range.start,
    range.end
  );
  const periodSiteEntries = filterItemsByDateRange(
    allSiteEntries,
    range.start,
    range.end
  );
  const cashbookEntries = filterItemsByDateRange(
    allPayments,
    range.start,
    range.end
  );

  const isLegacyScope = typeof scopeOrFilter === 'string';
  const legacyScope: PdfReportScope = isLegacyScope ? scopeOrFilter : 'parties';
  const reportFilter: ReportFilterSpec = isLegacyScope
    ? { scope: 'all' }
    : scopeOrFilter;

  const scoped = buildScopedReportData({
    filter: reportFilter,
    parties,
    transactions: periodTransactions,
    sites: allSites,
    siteEntries: periodSiteEntries,
  });

  const cashbookSummary = computeCashbookSummary(cashbookEntries);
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
  const filePrefix = isLegacyScope
    ? legacyScope === 'parties'
      ? 'mykhata-parties-report'
      : legacyScope === 'cashbook'
        ? 'mykhata-cashbook-report'
        : 'mykhata-report'
    : `mykhata-${reportFilter.scope}-report`;

  if (format === 'pdf') {
    const filename = `${filePrefix}-${range.period}-${stamp}.pdf`;
    const pdfBytes = buildPdfReportBytes({
      user,
      periodLabel: range.label,
      scope: legacyScope,
      reportFilter: isLegacyScope ? undefined : reportFilter,
      scopeLabel: isLegacyScope ? undefined : scoped.scopeLabel,
      sites: scoped.sites,
      siteEntries: scoped.siteEntries,
      sitesTotalAmount: scoped.sitesTotalAmount,
      summary: scoped.summary,
      cashbookSummary,
      paymentMethodBreakdown: scoped.paymentMethodBreakdown,
      monthlyBreakdown: scoped.monthlyBreakdown,
      cashbookPaymentMethodBreakdown: cashbookMethodBreakdown,
      cashbookMonthlyBreakdown,
      parties: scoped.parties,
      transactions: scoped.transactions,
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
  for (const p of scoped.parties) partyById[p.id] = p;
  const siteById: Record<string, (typeof scoped.sites)[number]> = {};
  for (const s of scoped.sites) siteById[s.id] = s;

  const includeParties = legacyScope === 'parties' || legacyScope === 'all';
  const includeCashbook =
    isLegacyScope && (legacyScope === 'cashbook' || legacyScope === 'all');

  const sections: (string | number)[][] = [
    [
      isLegacyScope
        ? legacyScope === 'parties'
          ? 'MyKhata Parties Report'
          : legacyScope === 'cashbook'
            ? 'MyKhata Cashbook Report'
            : 'MyKhata Business Report (Parties & Cashbook Separated)'
        : `MyKhata Report (${scoped.scopeLabel})`,
    ],
    ['Report Period', range.label],
    ...(!isLegacyScope ? [['Filter Scope', scoped.scopeLabel]] : []),
    ['Business', user.businessName],
    ['Owner', user.name],
    ['Mobile', user.number],
    ['Generated On', stamp],
  ];

  const isSinglePartyReport =
    !isLegacyScope &&
    (reportFilter.scope === 'customer' || reportFilter.scope === 'supplier');

  if (includeParties) {
    const isFocusedSingleScope =
      !isLegacyScope &&
      (reportFilter.scope === 'customer' ||
        reportFilter.scope === 'supplier' ||
        reportFilter.scope === 'site');

    const isSiteAllSections =
      !isLegacyScope &&
      reportFilter.scope === 'site' &&
      (!reportFilter.siteSubFilter || reportFilter.siteSubFilter === 'all');

    const txIdSet = new Set(scoped.transactions.map((t) => t.id));
    const linkedEntryByTxId: Record<string, (typeof scoped.siteEntries)[number]> = {};
    for (const entry of scoped.siteEntries) {
      if (entry.transactionId) linkedEntryByTxId[entry.transactionId] = entry;
    }
    const unlinkedSiteEntries = scoped.siteEntries.filter(
      (entry) => !entry.transactionId || !txIdSet.has(entry.transactionId)
    );

    const buildUnifiedCsvRows = (
      txList: typeof scoped.transactions,
      extraEntries: typeof scoped.siteEntries
    ) => {
      const combined = [
        ...txList.map((tx) => {
          const party = partyById[tx.partyId];
          const linked = linkedEntryByTxId[tx.id];
          const siteId = tx.siteId ?? linked?.siteId;
          const siteName = siteId ? siteById[siteId]?.name ?? '' : '';
          const actionLabel =
            party?.type === 'supplier'
              ? tx.type === 'got'
                ? 'Purchase'
                : 'Payment'
              : tx.type === 'gave'
                ? 'You Gave'
                : 'You Got';
          return {
            date: tx.date,
            partyId: tx.partyId,
            row: [
              tx.date.slice(0, 10),
              party?.name ?? 'Unknown',
              party?.type ?? 'customer',
              siteName,
              actionLabel,
              formatPaymentMethod(tx.paymentMethod),
              tx.amount,
              tx.note || linked?.note || '',
              linked?.billName ?? '',
            ],
          };
        }),
        ...extraEntries.map((entry) => {
          const linkedParty = entry.customerId
            ? partyById[entry.customerId]
            : undefined;
          const isGot = entry.type === 'got';
          const typeLabel =
            linkedParty?.type === 'supplier'
              ? isGot
                ? 'Purchase'
                : 'Payment'
              : isGot
                ? 'You Got'
                : 'You Gave';
          return {
            date: entry.date,
            partyId: entry.customerId,
            row: [
              entry.date.slice(0, 10),
              linkedParty?.name ?? '',
              linkedParty?.type ?? '',
              siteById[entry.siteId]?.name ?? 'Site',
              typeLabel,
              'Site Bill',
              entry.amount,
              entry.note ?? '',
              entry.billName ?? '',
            ],
          };
        }),
      ];
      combined.sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      );
      return combined;
    };

    const mapTxRow = (tx: (typeof scoped.transactions)[number]) => {
      const party = partyById[tx.partyId];
      const siteName = tx.siteId ? siteById[tx.siteId]?.name ?? '' : '';
      const actionLabel =
        party?.type === 'supplier'
          ? tx.type === 'got'
            ? 'Purchase'
            : 'Payment'
          : tx.type === 'gave'
            ? 'You Gave'
            : 'You Got';
      return [
        tx.date.slice(0, 10),
        party?.name ?? 'Unknown',
        party?.type ?? 'customer',
        siteName,
        actionLabel,
        formatPaymentMethod(tx.paymentMethod),
        tx.amount,
        tx.note ?? '',
      ];
    };

    const txHeader = [
      'Date',
      'Party',
      'Party Type',
      'Site',
      'Entry Type',
      'Payment Method',
      'Amount',
      'Note',
    ];

    const unifiedHeader = [
      ...txHeader,
      'Attachment',
    ];

    sections.push(
      [],
      ['SUMMARY', 'Amount (INR)'],
      ['Customer Receivable', scoped.summary.youWillGet],
      ['Total Payable', scoped.summary.youWillGive],
      ['Total Paid to Suppliers', scoped.summary.totalPaidToSuppliers],
      ['Builder Sites Total', scoped.sitesTotalAmount],
      [],
      ['Month-wise Breakdown'],
      ['Month', 'Received', 'Paid', 'Customer Credit Given'],
      ...scoped.monthlyBreakdown.map((m) => [
        m.label,
        m.received,
        m.paid,
        m.customerCredit,
      ])
    );

    if (isFocusedSingleScope) {
      const allUnified = buildUnifiedCsvRows(
        scoped.transactions,
        unlinkedSiteEntries
      );
      if (isSiteAllSections) {
        const custRows = allUnified
          .filter(
            (item) => !item.partyId || partyById[item.partyId]?.type !== 'supplier'
          )
          .map((item) => item.row);
        const suppRows = allUnified
          .filter(
            (item) => item.partyId && partyById[item.partyId]?.type === 'supplier'
          )
          .map((item) => item.row);
        sections.push(
          [],
          ['Section 1: Customer Transactions (Site)'],
          unifiedHeader,
          ...custRows,
          [],
          ['Section 2: Supplier Transactions (Site)'],
          unifiedHeader,
          ...suppRows
        );
      } else {
        sections.push(
          [],
          [
            reportFilter.scope === 'site'
              ? reportFilter.siteSubFilter === 'supplier'
                ? 'Supplier Site Transactions'
                : 'Customer Site Transactions'
              : reportFilter.reportMode === 'site_wise'
                ? 'Site-wise Transactions'
                : 'Party Transactions',
          ],
          unifiedHeader,
          ...allUnified.map((item) => item.row)
        );
      }
    } else {
      sections.push(
        [],
        ['Party Transactions'],
        txHeader,
        ...scoped.transactions.map(mapTxRow)
      );

      if (
        scoped.siteEntries.length > 0 ||
        (!isLegacyScope &&
          (reportFilter.scope === 'all_suppliers' ||
            reportFilter.scope === 'all_customers'))
      ) {
        const mapSiteRow = (entry: (typeof scoped.siteEntries)[number]) => {
          const linkedParty = entry.customerId
            ? partyById[entry.customerId]
            : undefined;
          const isGot = entry.type === 'got';
          const typeLabel =
            linkedParty?.type === 'supplier'
              ? isGot
                ? 'Purchase'
                : 'Payment'
              : isGot
                ? 'You Got'
                : 'You Gave';
          return [
            entry.date.slice(0, 10),
            siteById[entry.siteId]?.name ?? 'Site',
            linkedParty?.name ?? '',
            linkedParty?.type ?? '',
            typeLabel,
            entry.amount,
            entry.note ?? '',
            entry.billName ?? '',
          ];
        };
        const siteHeader = [
          'Date',
          'Site',
          'Party',
          'Party Type',
          'Type',
          'Amount',
          'Note',
          'Attachment',
        ];
        sections.push(
          [],
          ['Site Transactions & Bills'],
          siteHeader,
          ...scoped.siteEntries.map(mapSiteRow)
        );
      }
    }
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
