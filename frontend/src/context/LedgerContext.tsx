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
  transactionsRepo,
} from '@/db/repositories';
import {
  CashbookEntry,
  FrequentPartyItem,
  MonthlyBreakdownItem,
  Party,
  PaymentMethodTotals,
  Product,
  Transaction,
} from '@/types/khatabook';
import {
  computeCashbookSummary,
  computeFrequentPartiesBreakdown,
  computeMonthlyBreakdown,
  computePaymentMethodBreakdown,
  computeSummaryTotals,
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
  transactions: Transaction[];
  cashbookEntries: CashbookEntry[];
  products: Product[];
  isLoading: boolean;
  refreshLedger: () => Promise<void>;
  getPartyById: (id: string) => Party | undefined;
  getPartyBalance: (partyId: string) => number;
  getPartyTransactions: (partyId: string) => Transaction[];
  totals: LedgerTotals;
  cashbookTotals: CashbookTotals;
  partyPaymentMethodBreakdown: {
    received: PaymentMethodTotals;
    paid: PaymentMethodTotals;
    creditGiven: PaymentMethodTotals;
  };
  cashbookPaymentMethodBreakdown: {
    received: PaymentMethodTotals;
    paid: PaymentMethodTotals;
    creditGiven: PaymentMethodTotals;
  };
  partyMonthlyBreakdown: MonthlyBreakdownItem[];
  cashbookMonthlyBreakdown: MonthlyBreakdownItem[];
  frequentParties: FrequentPartyItem[];
  pendingReceivables: (Party & { balance: number })[];
}

const LedgerContext = createContext<LedgerContextValue | null>(null);

export function LedgerProvider({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();

  const [parties, setParties] = useState<Party[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [cashbookEntries, setCashbookEntries] = useState<CashbookEntry[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  const refreshLedger = useCallback(async () => {
    if (!user?.id) {
      setParties([]);
      setTransactions([]);
      setCashbookEntries([]);
      setProducts([]);
      return;
    }

    setIsLoading(true);
    try {
      const [partyList, txList, paymentList, productList] = await Promise.all([
        partiesRepo.listByUser(user.id),
        transactionsRepo.listByUser(user.id),
        paymentsRepo.listByUser(user.id),
        productsRepo.listByUser(user.id),
      ]);
      setParties(partyList);
      setTransactions(txList);
      setCashbookEntries(paymentList);
      setProducts(productList);
    } finally {
      setIsLoading(false);
    }
  }, [user?.id]);

  useEffect(() => {
    refreshLedger();
  }, [refreshLedger]);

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

  const cashbookPaymentMethodBreakdown = useMemo(
    () => computePaymentMethodBreakdown([], [], cashbookEntries),
    [cashbookEntries]
  );

  const partyMonthlyBreakdown = useMemo(
    () => computeMonthlyBreakdown(parties, transactions, []),
    [parties, transactions]
  );

  const cashbookMonthlyBreakdown = useMemo(
    () => computeMonthlyBreakdown([], [], cashbookEntries),
    [cashbookEntries]
  );

  const frequentParties = useMemo(
    () => computeFrequentPartiesBreakdown(parties, transactions, 5),
    [parties, transactions]
  );

  const pendingReceivables = useMemo(
    () =>
      parties
        .filter((p) => p.type !== 'supplier')
        .map((p) => ({ ...p, balance: balanceByParty[p.id] ?? 0 }))
        .filter((p) => p.balance > 0)
        .sort((a, b) => b.balance - a.balance),
    [parties, balanceByParty]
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

  return (
    <LedgerContext.Provider
      value={{
        parties,
        transactions,
        cashbookEntries,
        products,
        isLoading,
        refreshLedger,
        getPartyById,
        getPartyBalance,
        getPartyTransactions,
        totals,
        cashbookTotals,
        partyPaymentMethodBreakdown,
        cashbookPaymentMethodBreakdown,
        partyMonthlyBreakdown,
        cashbookMonthlyBreakdown,
        frequentParties,
        pendingReceivables,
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
