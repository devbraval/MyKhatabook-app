import {
  CashbookEntry,
  ExportPeriod,
  FrequentPartyItem,
  MonthlyBreakdownItem,
  Party,
  PaymentMethod,
  PaymentMethodTotals,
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

    if (tx.type === 'got') {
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

    if (tx.type === 'got') {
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
