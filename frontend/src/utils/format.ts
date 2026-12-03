import { PaymentMethod } from '@/types/khatabook';

export const PAYMENT_METHODS: { key: PaymentMethod; label: string }[] = [
  { key: 'cash', label: 'Cash' },
  { key: 'upi', label: 'UPI' },
  { key: 'net_banking', label: 'Net Banking' },
  { key: 'card', label: 'Card' },
  { key: 'other', label: 'Other' },
];

export function formatPaymentMethod(method?: string): string {
  switch (method) {
    case 'upi':
    case 'online':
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

export function formatCurrency(amount: number): string {
  const absolute = Math.abs(amount);
  const formatted = absolute.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  });
  return `₹${formatted}`;
}

export function formatShortDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return date.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return 'Today';
  if (diffDays === 1) return 'Yesterday';
  if (diffDays < 7) return `${diffDays} days ago`;
  return formatShortDate(isoDate);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
