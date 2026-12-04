import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { useAuth } from '@/context/AuthContext';
import {
  partiesRepo,
  paymentsRepo,
  productsRepo,
  sitesRepo,
  transactionsRepo,
} from '@/db/repositories';
import { ensureDemoSeededOnceForUser } from '@/db/seedDemoData';
import {
  CashbookEntry,
  FrequentPartyItem,
  MonthlyBreakdownItem,
  Party,
  PaymentMethodTotals,
  Product,
  Site,
  SiteEntry,
  Transaction,
} from '@/types/khatabook';
import {
  computeCashbookSummary,
  computeFrequentPartiesBreakdown,
  computeMonthlyBreakdown,
  computePaymentMethodBreakdown,
  computeSiteTotals,
  computeSummaryTotals,
  type SiteTotals,
} from '@/utils/ledgerAnalytics';

interface LedgerTotals {
  youWillGet: number;
  youWillGive: number;
  netBalance: number;
  totalPaidToSuppliers: number;
}

interface CashbookTotals {
  totalIn: number;
  totalOut: number;
  netCash: number;
}

interface LedgerContextValue {
  parties: Party[];
  customers: Party[];
  suppliers: Party[];
  transactions: Transaction[];
  cashbookEntries: CashbookEntry[];
  products: Product[];
  sites: Site[];
  siteEntries: SiteEntry[];
  isLoading: boolean;
  refreshLedger: () => Promise<void>;
  getPartyById: (id: string) => Party | undefined;
  getPartyBalance: (partyId: string) => number;
  getPartyTransactions: (partyId: string) => Transaction[];
  getSiteById: (id: string) => Site | undefined;
  getSiteEntries: (siteId: string) => SiteEntry[];
  getSiteTotal: (siteId: string) => number;
  getSiteBreakdown: (siteId: string) => SiteTotals;
  totalSitesAmount: number;
  totals: LedgerTotals;
  cashbookTotals: CashbookTotals;
  partyPaymentMethodBreakdown: {
    received: PaymentMethodTotals;
    paid: PaymentMethodTotals;
    creditGiven: PaymentMethodTotals;
  };
  partyMonthlyBreakdown: MonthlyBreakdownItem[];
  frequentParties: FrequentPartyItem[];
  pendingReceivables: (Party & { balance: number })[];
  pendingPayables: (Party & { balance: number })[];
}

const LedgerContext = createContext<LedgerContextValue | null>(null);

export function LedgerProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const [parties, setParties] = useState<Party[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cashbookEntries, setCashbookEntries] = useState<CashbookEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [sites, setSites] = useState<Site[]>([]);
  const [siteEntries, setSiteEntries] = useState<SiteEntry[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refreshLedger = useCallback(async () => {
    if (!user?.id) {
      setParties([]);
      setTransactions([]);
      setCashbookEntries([]);
      setProducts([]);
      setSites([]);
      setSiteEntries([]);
      return;
    }

    setIsLoading(true);
    try {
      await ensureDemoSeededOnceForUser(user.id);
      const [
        partyList,
        txList,
        paymentList,
        productList,
        siteList,
        siteEntryList,
      ] = await Promise.all([
        partiesRepo.listByUser(user.id),
        transactionsRepo.listByUser(user.id),
        paymentsRepo.listByUser(user.id),
        productsRepo.listByUser(user.id),
        sitesRepo.listSitesByUser(user.id),
        sitesRepo.listEntriesByUser(user.id),
      ]);
      setParties(partyList);
      setTransactions(txList);
      setCashbookEntries(paymentList);
      setProducts(productList);
      setSites(siteList);
      setSiteEntries(siteEntryList);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    refreshLedger();
  }, [refreshLedger]);

  const customers = useMemo(
    () => parties.filter((p) => p.type !== 'supplier'),
    [parties]
  );

  const suppliers = useMemo(
    () => parties.filter((p) => p.type === 'supplier'),
    [parties]
  );

  const { balanceByParty, summary: totals } = useMemo(
    () => computeSummaryTotals(parties, transactions),
    [parties, transactions]
  );

  const cashbookTotals = useMemo(
    () => computeCashbookSummary(cashbookEntries),
    [cashbookEntries]
  );

  const partyPaymentMethodBreakdown = useMemo(
    () => computePaymentMethodBreakdown(parties, transactions, []),
    [parties, transactions]
  );

  const partyMonthlyBreakdown = useMemo(
    () => computeMonthlyBreakdown(parties, transactions, []),
    [parties, transactions]
  );

  const frequentParties = useMemo(
    () => computeFrequentPartiesBreakdown(parties, transactions, 5),
    [parties, transactions]
  );

  const pendingReceivables = useMemo(
    () =>
      customers
        .map((p) => ({ ...p, balance: balanceByParty[p.id] ?? 0 }))
        .filter((p) => p.balance > 0)
        .sort((a, b) => b.balance - a.balance),
    [customers, balanceByParty]
  );

  const pendingPayables = useMemo(
    () =>
      parties
        .map((p) => ({ ...p, balance: balanceByParty[p.id] ?? 0 }))
        .filter((p) => p.balance < 0)
        .map((p) => ({ ...p, balance: Math.abs(p.balance) }))
        .sort((a, b) => b.balance - a.balance),
    [parties, balanceByParty]
  );

  const siteTotalsMap = useMemo(() => {
    const grouped: Record<string, SiteEntry[]> = {};
    for (const entry of siteEntries) {
      if (!grouped[entry.siteId]) {
        grouped[entry.siteId] = [];
      }
      grouped[entry.siteId].push(entry);
    }
    const map: Record<string, SiteTotals> = {};
    for (const [siteId, entries] of Object.entries(grouped)) {
      map[siteId] = computeSiteTotals(entries, parties);
    }
    return map;
  }, [siteEntries, parties]);

  const totalSitesAmount = useMemo(
    () => computeSiteTotals(siteEntries, parties).net,
    [siteEntries, parties]
  );

  const getPartyById = useCallback(
    (id: string) => parties.find((p) => p.id === id),
    [parties]
  );

  const getPartyBalance = useCallback(
    (partyId: string) => balanceByParty[partyId] ?? 0,
    [balanceByParty]
  );

  const getPartyTransactions = useCallback(
    (partyId: string) =>
      transactions
        .filter((tx) => tx.partyId === partyId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [transactions]
  );

  const getSiteById = useCallback(
    (id: string) => sites.find((s) => s.id === id),
    [sites]
  );

  const getSiteEntries = useCallback(
    (siteId: string) =>
      siteEntries
        .filter((e) => e.siteId === siteId)
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()),
    [siteEntries]
  );

  const getSiteTotal = useCallback(
    (siteId: string) => siteTotalsMap[siteId]?.net ?? 0,
    [siteTotalsMap]
  );

  const getSiteBreakdown = useCallback(
    (siteId: string): SiteTotals =>
      siteTotalsMap[siteId] ?? { getting: 0, giving: 0, net: 0 },
    [siteTotalsMap]
  );

  return (
    <LedgerContext.Provider
      value={{
        parties,
        customers,
        suppliers,
        transactions,
        cashbookEntries,
        products,
        sites,
        siteEntries,
        isLoading,
        refreshLedger,
        getPartyById,
        getPartyBalance,
        getPartyTransactions,
        getSiteById,
        getSiteEntries,
        getSiteTotal,
        getSiteBreakdown,
        totalSitesAmount,
        totals,
        cashbookTotals,
        partyPaymentMethodBreakdown,
        partyMonthlyBreakdown,
        frequentParties,
        pendingReceivables,
        pendingPayables,
      }}>
      {children}
    </LedgerContext.Provider>
  );
}

export function useLedger() {
  const ctx = useContext(LedgerContext);
  if (!ctx) {
    throw new Error('useLedger must be used within a LedgerProvider');
  }
  return ctx;
}
