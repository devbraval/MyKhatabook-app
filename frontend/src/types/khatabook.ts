export type PartyType = 'customer' | 'supplier';

export type TransactionType = 'gave' | 'got';

export type CashbookType = 'in' | 'out';

export type PaymentMethod = 'cash' | 'upi' | 'net_banking' | 'card' | 'other';

export interface UserProfile {
  id: string;
  name: string;
  businessName: string;
  number: string;
}

export interface Party {
  id: string;
  userId?: string;
  name: string;
  phone: string;
  type: PartyType;
  createdAt: string;
  updatedAt: string;
}

export interface Transaction {
  id: string;
  userId?: string;
  partyId: string;
  type: TransactionType;
  amount: number;
  paymentMethod?: PaymentMethod;
  note: string;
  date: string;
}

export interface CashbookEntry {
  id: string;
  userId?: string;
  type: CashbookType;
  amount: number;
  note: string;
  paymentMode: PaymentMethod | 'online';
  date: string;
}

export interface Product {
  id: string;
  userId?: string;
  name: string;
  sku: string;
  price: number;
  stock: number;
  unit: string;
  createdAt: string;
  updatedAt: string;
}

export interface PaymentMethodTotals {
  cash: number;
  upi: number;
  net_banking: number;
  card: number;
  other: number;
  total: number;
}

export interface MonthlyBreakdownItem {
  month: string;
  label: string;
  received: number;
  paid: number;
  customerCredit: number;
}

export interface FrequentPartyItem {
  partyId: string;
  name: string;
  partyType: PartyType;
  txCount: number;
  totalAmount: number;
}

export type ExportPeriod = 'today' | 'weekly' | 'monthly' | 'yearly' | 'all';

export type CsvEntityType =
  | 'customers'
  | 'transactions'
  | 'payments'
  | 'products';

export interface BackupManifest {
  app: 'MyKhata';
  version: number;
  exportedAt: string;
  businessName: string;
  ownerName: string;
  counts: {
    customers: number;
    transactions: number;
    payments: number;
    products: number;
  };
}
