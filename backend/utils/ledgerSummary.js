export const PAYMENT_METHODS = ['cash', 'upi', 'net_banking', 'card', 'other'];

export function normalizePaymentMethod(method) {
  if (typeof method !== 'string') return 'cash';
  const cleaned = method.trim().toLowerCase();
  if (cleaned === 'online') return 'upi';
  if (PAYMENT_METHODS.includes(cleaned)) return cleaned;
  return 'cash';
}

export function formatPaymentMethodLabel(method) {
  switch (normalizePaymentMethod(method)) {
    case 'upi':
      return 'UPI';
    case 'net_banking':
      return 'Net Banking';
    case 'card':
      return 'Card';
    case 'other':
      return 'Other';
    case 'cash':
    default:
      return 'Cash';
  }
}

function createEmptyMethodMap() {
  return {
    cash: 0,
    upi: 0,
    net_banking: 0,
    card: 0,
    other: 0,
    total: 0,
  };
}

export function computeBalances(parties, transactions) {
  const balanceByParty = {};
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
      if (bal > 0) {
        totalPaidToSuppliers += bal;
      } else if (bal < 0) {
        youWillGive += Math.abs(bal);
      }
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

export function computeCashbookSummary(entries) {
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
  parties,
  transactions,
  cashbookEntries = []
) {
  const partyTypeById = {};
  for (const party of parties) {
    partyTypeById[party.id] = party.type;
  }

  const received = createEmptyMethodMap();
  const paid = createEmptyMethodMap();

  for (const tx of transactions) {
    const method = normalizePaymentMethod(tx.paymentMethod);
    const partyType = partyTypeById[tx.partyId];

    if (tx.type === 'got') {
      received[method] += tx.amount;
      received.total += tx.amount;
    } else if (tx.type === 'gave' && partyType === 'supplier') {
      paid[method] += tx.amount;
      paid.total += tx.amount;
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

  return { received, paid };
}

function getMonthKey(isoDate) {
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return null;
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

function formatMonthLabel(monthKey) {
  const [yearStr, monthStr] = monthKey.split('-');
  const d = new Date(Number(yearStr), Number(monthStr) - 1, 1);
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function computeMonthlyBreakdown(
  parties,
  transactions,
  cashbookEntries = []
) {
  const partyTypeById = {};
  for (const party of parties) {
    partyTypeById[party.id] = party.type;
  }

  const monthMap = {};
  const ensureMonth = (key) => {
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

export const EXPORT_PERIODS = ['today', 'weekly', 'monthly', 'yearly', 'all'];

export function getPeriodRange(period = 'all', referenceDate = new Date()) {
  const clean = String(period || 'all').trim().toLowerCase();
  const end = new Date(referenceDate);
  end.setHours(23, 59, 59, 999);

  if (clean === 'today') {
    const start = new Date(referenceDate);
    start.setHours(0, 0, 0, 0);
    return {
      period: 'today',
      label: `Today (${start.toISOString().slice(0, 10)})`,
      start,
      end,
    };
  }

  if (clean === 'weekly') {
    const start = new Date(referenceDate);
    start.setDate(start.getDate() - 6);
    start.setHours(0, 0, 0, 0);
    return {
      period: 'weekly',
      label: `Weekly (${start.toISOString().slice(0, 10)} to ${end
        .toISOString()
        .slice(0, 10)})`,
      start,
      end,
    };
  }

  if (clean === 'monthly') {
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
      period: 'monthly',
      label: `Monthly (${monthName})`,
      start,
      end,
    };
  }

  if (clean === 'yearly') {
    const start = new Date(referenceDate.getFullYear(), 0, 1, 0, 0, 0, 0);
    return {
      period: 'yearly',
      label: `Yearly (${referenceDate.getFullYear()})`,
      start,
      end,
    };
  }

  return {
    period: 'all',
    label: 'All Time',
    start: null,
    end: null,
  };
}

export function filterItemsByDateRange(items, start, end) {
  if (!start || !end) return items;
  const startMs = start.getTime();
  const endMs = end.getTime();
  return items.filter((item) => {
    const t = new Date(item.date).getTime();
    return !Number.isNaN(t) && t >= startMs && t <= endMs;
  });
}
