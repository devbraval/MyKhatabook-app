import { AppLanguage, TRANSLATIONS, translate } from '@/i18n/translations';
import { PaymentMethod } from '@/types/khatabook';

export const PAYMENT_METHODS: { key: PaymentMethod; label: string }[] = [
  { key: 'cash', label: 'Cash' },
  { key: 'upi', label: 'UPI' },
  { key: 'net_banking', label: 'Net Banking' },
  { key: 'card', label: 'Card' },
  { key: 'other', label: 'Other' },
];

function getIntlLocale(lang: AppLanguage): string {
  if (lang === 'gu') return 'gu-IN';
  if (lang === 'hi') return 'hi-IN';
  return 'en-IN';
}

export function formatPaymentMethod(
  method?: string,
  lang: AppLanguage = 'en'
): string {
  const dict = TRANSLATIONS[lang] ?? TRANSLATIONS.en;
  switch (method) {
    case 'upi':
    case 'online':
      return dict.pmUpi;
    case 'net_banking':
      return dict.pmNetBanking;
    case 'card':
      return dict.pmCard;
    case 'other':
      return dict.pmOther;
    case 'cash':
    default:
      return dict.pmCash;
  }
}

export function formatCurrency(amount: number): string {
  const absolute = Math.abs(amount);
  const formatted = absolute.toLocaleString('en-IN', {
    maximumFractionDigits: 2,
  });
  return `₹${formatted}`;
}

export function formatSignedCurrency(amount: number): string {
  const prefix = amount > 0 ? '+' : amount < 0 ? '-' : '';
  return `${prefix}${formatCurrency(amount)}`;
}

export function formatShortDate(
  isoDate: string,
  lang: AppLanguage = 'en'
): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return isoDate;
  }
  return date.toLocaleDateString(getIntlLocale(lang), {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatRelativeTime(
  isoDate: string,
  lang: AppLanguage = 'en'
): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const diffMs = Date.now() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
  if (diffDays <= 0) return translate(lang, 'today');
  if (diffDays === 1) return translate(lang, 'yesterday');
  if (diffDays < 7) return translate(lang, 'daysAgo', { count: diffDays });
  return formatShortDate(isoDate, lang);
}

export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
}
