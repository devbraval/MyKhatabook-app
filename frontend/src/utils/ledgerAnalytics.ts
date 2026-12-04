import {
  CashbookEntry,
  ExportPeriod,
  FrequentPartyItem,
  MonthlyBreakdownItem,
  Party,
  PaymentMethod,
  PaymentMethodTotals,
  ReportFilterSpec,
  Site,
  SiteEntry,
  Transaction,
} from '@/types/khatabook';

export const VALID_PAYMENT_METHODS: PaymentMethod[] = [
  'cash',
  'upi',
  'net_banking',
  'card',
  'other',
];

export function normalizePaymentMethod(method?: string | null): PaymentMethod {
  if (typeof method !== 'string') return 'cash';
  const cleaned = method.trim().toLowerCase();
  if (cleaned === 'online') return 'upi';
  if ((VALID_PAYMENT_METHODS as string[]).includes(cleaned)) {
    return cleaned as PaymentMethod;
  }
  return 'cash';
}

function createEmptyMethodMap(): PaymentMethodTotals {
  return {
    cash: 0,
    upi: 0,
    net_banking: 0,
    card: 0,
    other: 0,
    total: 0,
  };
}

export function computeSummaryTotals(
  parties: Party[],
  transactions: Transaction[]
) {
  const balanceByParty: Record<string, number> = {};
  for (const tx of transactions) {
    const delta = tx.type === 'gave' ? tx.amount : -tx.amount;
    balanceByParty[tx.partyId] = (balanceByParty[tx.partyId] ?? 0) + delta;
  }

  let youWillGet = 0;
  let youWillGive = 0;
  let totalPaidToSuppliers = 0;

  for (const party of parties) {
    const bal = balanceByParty[party.id] ?? 0;
    if (party.type === 'supplier') {
      if (bal > 0) totalPaidToSuppliers += bal;
      else if (bal < 0) youWillGive += Math.abs(bal);
    } else {
      if (bal > 0) youWillGet += bal;
      else if (bal < 0) youWillGive += Math.abs(bal);
    }
  }

  return {
    balanceByParty,
    summary: {
      youWillGet,
      youWillGive,
      netBalance: youWillGet - youWillGive,
      totalPaidToSuppliers,
    },
  };
}

export function computeCashbookSummary(entries: CashbookEntry[]) {
  let totalIn = 0;
  let totalOut = 0;
  for (const entry of entries) {
    if (entry.type === 'in') totalIn += entry.amount;
    else totalOut += entry.amount;
  }
  return {
    totalIn,
    totalOut,
    netCash: totalIn - totalOut,
  };
}

export function computePaymentMethodBreakdown(
  parties: Party[],
  transactions: Transaction[],
  cashbookEntries: CashbookEntry[] = []
): {
  received: PaymentMethodTotals;
  paid: PaymentMethodTotals;
  creditGiven: PaymentMethodTotals;
} {
  const partyTypeById: Record<string, Party['type']> = {};
  for (const party of parties) {
    partyTypeById[party.id] = party.type;
  }

  const received = createEmptyMethodMap();
  const paid = createEmptyMethodMap();
  const creditGiven = createEmptyMethodMap();

  for (const tx of transactions) {
    const method = normalizePaymentMethod(tx.paymentMethod);
    const partyType = partyTypeById[tx.partyId];

    if (tx.type === 'got' && partyType === 'supplier') {
      creditGiven[method] += tx.amount;
      creditGiven.total += tx.amount;
    } else if (tx.type === 'got') {
      received[method] += tx.amount;
      received.total += tx.amount;
    } else if (tx.type === 'gave' && partyType === 'supplier') {
      paid[method] += tx.amount;
      paid.total += tx.amount;
    } else if (tx.type === 'gave') {
      creditGiven[method] += tx.amount;
      creditGiven.total += tx.amount;
    }
  }

  for (const entry of cashbookEntries) {
    const method = normalizePaymentMethod(entry.paymentMode);
    if (entry.type === 'in') {
      received[method] += entry.amount;
      received.total += entry.amount;
    } else if (entry.type === 'out') {
      paid[method] += entry.amount;
      paid.total += entry.amount;
    }
  }

  return { received, paid, creditGiven };
}

function getMonthKey(isoDate: string): string | null {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function formatMonthLabel(monthKey: string): string {
  const [yearStr, monthStr] = monthKey.split('-');
  const d = new Date(Number(yearStr), Number(monthStr) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function computeMonthlyBreakdown(
  parties: Party[],
  transactions: Transaction[],
  cashbookEntries: CashbookEntry[] = []
): MonthlyBreakdownItem[] {
  const partyTypeById: Record<string, Party['type']> = {};
  for (const party of parties) {
    partyTypeById[party.id] = party.type;
  }

  const monthMap: Record<string, MonthlyBreakdownItem> = {};
  const ensureMonth = (key: string) => {
    if (!monthMap[key]) {
      monthMap[key] = {
        month: key,
        label: formatMonthLabel(key),
        received: 0,
        paid: 0,
        customerCredit: 0,
      };
    }
    return monthMap[key];
  };

  for (const tx of transactions) {
    const key = getMonthKey(tx.date);
    if (!key) continue;
    const bucket = ensureMonth(key);
    const partyType = partyTypeById[tx.partyId];

    if (tx.type === 'got' && partyType === 'supplier') {
      bucket.customerCredit += tx.amount;
    } else if (tx.type === 'got') {
      bucket.received += tx.amount;
    } else if (tx.type === 'gave') {
      if (partyType === 'supplier') {
        bucket.paid += tx.amount;
      } else {
        bucket.customerCredit += tx.amount;
      }
    }
  }

  for (const entry of cashbookEntries) {
    const key = getMonthKey(entry.date);
    if (!key) continue;
    const bucket = ensureMonth(key);
    if (entry.type === 'in') {
      bucket.received += entry.amount;
    } else if (entry.type === 'out') {
      bucket.paid += entry.amount;
    }
  }

  return Object.values(monthMap).sort((a, b) => a.month.localeCompare(b.month));
}

export function computeFrequentPartiesBreakdown(
  parties: Party[],
  transactions: Transaction[],
  maxSlices = 5
): FrequentPartyItem[] {
  const partyById: Record<string, Party> = {};
  for (const p of parties) {
    partyById[p.id] = p;
  }

  const statsMap: Record<string, FrequentPartyItem> = {};
  for (const tx of transactions) {
    const party = partyById[tx.partyId];
    if (!party) continue;
    if (!statsMap[party.id]) {
      statsMap[party.id] = {
        partyId: party.id,
        name: party.name,
        partyType: party.type,
        txCount: 0,
        totalAmount: 0,
      };
    }
    statsMap[party.id].txCount += 1;
    statsMap[party.id].totalAmount += tx.amount;
  }

  const sorted = Object.values(statsMap).sort((a, b) => {
    if (b.txCount !== a.txCount) return b.txCount - a.txCount;
    return b.totalAmount - a.totalAmount;
  });

  if (sorted.length <= maxSlices) {
    return sorted;
  }

  const top = sorted.slice(0, maxSlices);
  const rest = sorted.slice(maxSlices);
  const otherItem: FrequentPartyItem = {
    partyId: '__others__',
    name: `Others (${rest.length})`,
    partyType: 'customer',
    txCount: rest.reduce((s, r) => s + r.txCount, 0),
    totalAmount: rest.reduce((s, r) => s + r.totalAmount, 0),
  };
  return [...top, otherItem];
}

export function getExportPeriodInfo(
  period: ExportPeriod = 'all',
  referenceDate = new Date()
) {
  const end = new Date(referenceDate);
  end.setHours(23, 59, 59, 999);

  if (period === 'today') {
    const start = new Date(referenceDate);
    start.setHours(0, 0, 0, 0);
    return {
      period: 'today' as ExportPeriod,
      label: `Today (${start.toISOString().slice(0, 10)})`,
      start,
      end,
    };
  }

  if (period === 'weekly') {
    const start = new Date(referenceDate);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return {
      period: 'weekly' as ExportPeriod,
      label: `Weekly (${start.toISOString().slice(0, 10)} to ${end
        .toISOString()
        .slice(0, 10)})`,
      start,
      end,
    };
  }

  if (period === 'monthly') {
    const start = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      1,
      0,
      0,
      0,
      0
    );
    const monthName = start.toLocaleDateString('en-US', {
      month: 'short',
      year: 'numeric',
    });
    return {
      period: 'monthly' as ExportPeriod,
      label: `Monthly (${monthName})`,
      start,
      end,
    };
  }

  if (period === 'yearly') {
    const start = new Date(referenceDate.getFullYear(), 0, 1, 0, 0, 0, 0);
    return {
      period: 'yearly' as ExportPeriod,
      label: `Yearly (${referenceDate.getFullYear()})`,
      start,
      end,
    };
  }

  return {
    period: 'all' as ExportPeriod,
    label: 'All Time',
    start: null as Date | null,
    end: null as Date | null,
  };
}

export function filterItemsByDateRange<T extends { date: string }>(
  items: T[],
  start: Date | null,
  end: Date | null
): T[] {
  if (!start || !end) return items;
  const startMs = start.getTime();
  const endMs = end.getTime();
  return items.filter((item) => {
    const t = new Date(item.date).getTime();
    return !Number.isNaN(t) && t >= startMs && t <= endMs;
  });
}

export interface SiteTotals {
  getting: number;
  giving: number;
  net: number;
}

/**
 * Unified direction rule across ledgers, sites, and reports:
 * - For Customers & standalone sites: `got` (You Got) is positive/green, `gave` (You Gave) is negative/red.
 * - For Suppliers: `gave` (Payment) is positive/green, `got` (Purchase) is negative/red.
 */
export function isPositiveLedgerFlow(
  type: 'gave' | 'got',
  partyType?: Party['type']
): boolean {
  return partyType === 'supplier' ? type === 'gave' : type === 'got';
}

export function computeSiteTotals(
  siteEntries: SiteEntry[],
  parties: Party[] = []
): SiteTotals {
  const partyTypeById: Record<string, Party['type']> = {};
  for (const p of parties) {
    partyTypeById[p.id] = p.type;
  }

  let getting = 0;
  let giving = 0;
  for (const entry of siteEntries) {
    const entryType = entry.type === 'got' ? 'got' : 'gave';
    const partyType = entry.customerId ? partyTypeById[entry.customerId] : undefined;
    if (isPositiveLedgerFlow(entryType, partyType)) {
      getting += entry.amount;
    } else {
      giving += entry.amount;
    }
  }
  return {
    getting,
    giving,
    net: getting - giving,
  };
}

export interface DateWiseSummaryRow {
  dateKey: string;
  dateIso: string;
  getting: number;
  giving: number;
  net: number;
  count: number;
}

export interface ScopedReportData {
  filter: ReportFilterSpec;
  scopeLabel: string;
  parties: Party[];
  transactions: Transaction[];
  sites: Site[];
  siteEntries: SiteEntry[];
  summary: ReturnType<typeof computeSummaryTotals>['summary'];
  balanceByParty: Record<string, number>;
  pendingReceivables: (Party & { balance: number })[];
  pendingPayables: (Party & { balance: number })[];
  sitesTotalAmount: number;
  dateWiseSummary: DateWiseSummaryRow[];
  totalGetting: number;
  totalGiving: number;
  totalNetSum: number;
  monthlyBreakdown: MonthlyBreakdownItem[];
  paymentMethodBreakdown: {
    received: PaymentMethodTotals;
    paid: PaymentMethodTotals;
    creditGiven: PaymentMethodTotals;
  };
  frequentParties: FrequentPartyItem[];
}

function getLocalDayKey(isoDate: string): { key: string; dateIso: string } | null {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return null;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return {
    key: `${y}-${m}-${day}`,
    dateIso: new Date(y, d.getMonth(), d.getDate(), 12, 0, 0, 0).toISOString(),
  };
}

export function buildScopedReportData(params: {
  filter: ReportFilterSpec;
  parties: Party[];
  transactions: Transaction[];
  sites: Site[];
  siteEntries: SiteEntry[];
}): ScopedReportData {
  const {
    filter,
    parties: allParties,
    transactions: allTransactions,
    sites: allSites,
    siteEntries: allSiteEntries,
  } = params;

  const customerIds = new Set(
    allParties.filter((p) => p.type === 'customer').map((p) => p.id)
  );
  const supplierIds = new Set(
    allParties.filter((p) => p.type === 'supplier').map((p) => p.id)
  );

  let parties: Party[] = allParties;
  let transactions: Transaction[] = allTransactions;
  let sites: Site[] = allSites;
  let siteEntries: SiteEntry[] = allSiteEntries;
  let scopeLabel = 'All Customers, Suppliers & Sites';

  switch (filter.scope) {
    case 'all_customers': {
      parties = allParties.filter((p) => p.type === 'customer');
      transactions = allTransactions.filter((tx) => customerIds.has(tx.partyId));
      siteEntries = allSiteEntries.filter(
        (e) => !e.customerId || customerIds.has(e.customerId)
      );
      scopeLabel = 'All Customers';
      break;
    }
    case 'customer':
    case 'supplier': {
      const target = allParties.find(
        (p) => p.id === filter.partyId && p.type === filter.scope
      );
      const roleTitle = filter.scope === 'supplier' ? 'Supplier' : 'Customer';
      parties = target ? [target] : [];
      const allPartySiteEntries = target
        ? allSiteEntries.filter((e) => e.customerId === target.id)
        : [];
      const allPartyTxs = target
        ? allTransactions.filter((tx) => tx.partyId === target.id)
        : [];

      if (filter.reportMode === 'site_wise') {
        siteEntries = filter.siteId
          ? allPartySiteEntries.filter((e) => e.siteId === filter.siteId)
          : allPartySiteEntries;
        const linkedTxIds = new Set(
          siteEntries.map((e) => e.transactionId).filter(Boolean) as string[]
        );
        transactions = allPartyTxs.filter((tx) =>
          filter.siteId
            ? tx.siteId === filter.siteId || linkedTxIds.has(tx.id)
            : Boolean(tx.siteId) || linkedTxIds.has(tx.id)
        );
      } else {
        siteEntries = allPartySiteEntries;
        transactions = allPartyTxs;
      }

      const referencedSiteIds = new Set<string>();
      for (const e of siteEntries) referencedSiteIds.add(e.siteId);
      for (const tx of transactions) {
        if (tx.siteId) referencedSiteIds.add(tx.siteId);
      }
      if (filter.siteId) referencedSiteIds.add(filter.siteId);
      sites = allSites.filter((s) =>
        filter.siteId ? s.id === filter.siteId : referencedSiteIds.has(s.id)
      );

      if (!target) {
        scopeLabel = roleTitle;
      } else if (filter.reportMode === 'site_wise') {
        const specificSite = filter.siteId
          ? allSites.find((s) => s.id === filter.siteId)
          : undefined;
        scopeLabel = specificSite
          ? `${roleTitle} Site-wise (${specificSite.name}): ${target.name}`
          : `${roleTitle} Site-wise: ${target.name}`;
      } else {
        scopeLabel = `${roleTitle}: ${target.name}`;
      }
      break;
    }
    case 'all_suppliers': {
      parties = allParties.filter((p) => p.type === 'supplier');
      transactions = allTransactions.filter((tx) => supplierIds.has(tx.partyId));
      siteEntries = allSiteEntries.filter((e) => supplierIds.has(e.customerId));
      const supplierSiteIds = new Set<string>();
      for (const s of allSites) {
        if (supplierIds.has(s.customerId)) supplierSiteIds.add(s.id);
      }
      for (const e of siteEntries) supplierSiteIds.add(e.siteId);
      for (const tx of transactions) {
        if (tx.siteId) supplierSiteIds.add(tx.siteId);
      }
      sites = allSites.filter((s) => supplierSiteIds.has(s.id));
      scopeLabel = 'All Suppliers';
      break;
    }
    case 'site': {
      const targetSite = allSites.find((s) => s.id === filter.siteId);
      sites = targetSite ? [targetSite] : [];
      const allTargetSiteEntries = targetSite
        ? allSiteEntries.filter((e) => e.siteId === targetSite.id)
        : [];
      const allSiteLinkedTxIds = new Set(
        allTargetSiteEntries
          .map((e) => e.transactionId)
          .filter(Boolean) as string[]
      );
      const allTargetSiteTxs = targetSite
        ? allTransactions.filter(
            (tx) => tx.siteId === targetSite.id || allSiteLinkedTxIds.has(tx.id)
          )
        : [];

      const isSingleSubParty =
        (filter.siteSubFilter === 'customer' ||
          filter.siteSubFilter === 'supplier') &&
        Boolean(filter.partyId);

      if (isSingleSubParty && filter.partyId) {
        const subParty = allParties.find(
          (p) => p.id === filter.partyId && p.type === filter.siteSubFilter
        );
        siteEntries = allTargetSiteEntries.filter(
          (e) => (e.customerId || targetSite?.customerId) === filter.partyId
        );
        const subLinkedTxIds = new Set(
          siteEntries.map((e) => e.transactionId).filter(Boolean) as string[]
        );
        transactions = allTargetSiteTxs.filter(
          (tx) => tx.partyId === filter.partyId || subLinkedTxIds.has(tx.id)
        );
        parties = subParty ? [subParty] : [];
        scopeLabel = targetSite
          ? `Site: ${targetSite.name} (${subParty ? subParty.name : filter.siteSubFilter})`
          : 'Site';
      } else {
        siteEntries = allTargetSiteEntries;
        transactions = allTargetSiteTxs;
        const referencedPartyIds = new Set<string>();
        if (targetSite?.customerId) referencedPartyIds.add(targetSite.customerId);
        for (const e of siteEntries) {
          if (e.customerId) referencedPartyIds.add(e.customerId);
        }
        for (const tx of transactions) referencedPartyIds.add(tx.partyId);
        parties = allParties.filter((p) => referencedPartyIds.has(p.id));
        scopeLabel = targetSite ? `Site: ${targetSite.name}` : 'Site';
      }
      break;
    }
    case 'all':
    default: {
      break;
    }
  }

  const { balanceByParty, summary } = computeSummaryTotals(parties, transactions);
  const pendingReceivables = parties
    .filter((p) => p.type === 'customer' && (balanceByParty[p.id] ?? 0) > 0)
    .map((p) => ({ ...p, balance: balanceByParty[p.id] ?? 0 }))
    .sort((a, b) => b.balance - a.balance);

  const pendingPayables = parties
    .filter((p) => (balanceByParty[p.id] ?? 0) < 0)
    .map((p) => ({ ...p, balance: Math.abs(balanceByParty[p.id] ?? 0) }))
    .sort((a, b) => b.balance - a.balance);

  const sitesTotalAmount = computeSiteTotals(siteEntries, allParties).net;

  // For site/legacy entries without linked transaction records, mirror unlinked site entries cleanly for monthly chart continuity
  const txIdSet = new Set(transactions.map((t) => t.id));
  const syntheticSiteTxs: Transaction[] = siteEntries
    .filter((e) => !e.transactionId || !txIdSet.has(e.transactionId))
    .map((e) => ({
      id: `site-synth-${e.id}`,
      partyId: e.customerId || '__site_customer__',
      type: e.type === 'got' ? 'got' : 'gave',
      amount: e.amount,
      paymentMethod: 'cash',
      note: e.note,
      date: e.date,
      siteId: e.siteId,
    }));

  const chartTransactions =
    filter.scope === 'site' && syntheticSiteTxs.length > 0
      ? [...transactions, ...syntheticSiteTxs]
      : transactions;

  const monthlyBreakdown = computeMonthlyBreakdown(
    parties,
    chartTransactions,
    []
  );
  const paymentMethodBreakdown = computePaymentMethodBreakdown(
    parties,
    chartTransactions,
    []
  );
  const frequentParties = computeFrequentPartiesBreakdown(parties, transactions);

  const partyTypeMap: Record<string, Party['type']> = {};
  for (const p of parties) {
    partyTypeMap[p.id] = p.type;
  }

  const dayMap: Record<string, DateWiseSummaryRow> = {};
  let totalGetting = 0;
  let totalGiving = 0;

  const sourceTxs =
    filter.scope === 'site' && syntheticSiteTxs.length > 0
      ? [...transactions, ...syntheticSiteTxs]
      : transactions;

  for (const tx of sourceTxs) {
    const dayInfo = getLocalDayKey(tx.date);
    if (!dayInfo) continue;
    if (!dayMap[dayInfo.key]) {
      dayMap[dayInfo.key] = {
        dateKey: dayInfo.key,
        dateIso: dayInfo.dateIso,
        getting: 0,
        giving: 0,
        net: 0,
        count: 0,
      };
    }
    const row = dayMap[dayInfo.key];
    const pType = partyTypeMap[tx.partyId] ?? 'customer';
    const isGetting = isPositiveLedgerFlow(tx.type, pType);

    if (isGetting) {
      row.getting += tx.amount;
      totalGetting += tx.amount;
    } else {
      row.giving += tx.amount;
      totalGiving += tx.amount;
    }
    row.net = row.getting - row.giving;
    row.count += 1;
  }

  const dateWiseSummary = Object.values(dayMap).sort((a, b) =>
    b.dateKey.localeCompare(a.dateKey)
  );
  const totalNetSum = totalGetting - totalGiving;

  return {
    filter,
    scopeLabel,
    parties,
    transactions,
    sites,
    siteEntries,
    summary,
    balanceByParty,
    pendingReceivables,
    pendingPayables,
    sitesTotalAmount,
    dateWiseSummary,
    totalGetting,
    totalGiving,
    totalNetSum,
    monthlyBreakdown,
    paymentMethodBreakdown,
    frequentParties,
  };
}
