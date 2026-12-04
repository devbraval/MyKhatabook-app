import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AmountWithBillInput,
  type BillAttachmentValue,
} from '@/components/khatabook/AmountWithBillInput';
import { CustomerDropdown } from '@/components/khatabook/CustomerDropdown';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { SiteDropdown } from '@/components/khatabook/SiteDropdown';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { paymentsRepo, transactionsRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { CashbookType, PaymentMethod, TransactionType } from '@/types/khatabook';
import { formatPaymentMethod, PAYMENT_METHODS } from '@/utils/format';

function normalizeMethodParam(value?: string): PaymentMethod {
  if (!value) return 'cash';
  if (value === 'online') return 'upi';
  const match = PAYMENT_METHODS.find((m) => m.key === value);
  return match ? match.key : 'cash';
}

export default function AddTransactionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{
    mode?: string;
    partyId?: string;
    partyType?: string;
    entryId?: string;
    type?: string;
    amount?: string;
    paymentMethod?: string;
    note?: string;
    date?: string;
    siteId?: string;
    billUri?: string;
    billName?: string;
    billMime?: string;
  }>();

  const { language, t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { customers, suppliers, sites, getPartyById, refreshLedger } = useLedger();

  const isEditing = Boolean(params.entryId);
  const isCashbook = params.mode === 'cashbook';

  const [selectedPartyId, setSelectedPartyId] = useState(params.partyId ?? '');
  const [selectedSiteId, setSelectedSiteId] = useState(params.siteId ?? '');
  const party = selectedPartyId ? getPartyById(selectedPartyId) : undefined;
  const isSupplier =
    party?.type === 'supplier' || params.partyType === 'supplier';

  const initialPartyType: TransactionType =
    params.type === 'got'
      ? 'got'
      : params.type === 'gave'
        ? 'gave'
        : isSupplier
          ? 'got'
          : 'gave';
  const initialCashType: CashbookType = params.type === 'out' ? 'out' : 'in';

  const [partyTxType, setPartyTxType] = useState<TransactionType>(initialPartyType);
  const [cashTxType, setCashTxType] = useState<CashbookType>(initialCashType);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>(() =>
    normalizeMethodParam(params.paymentMethod)
  );
  const [amount, setAmount] = useState(params.amount ?? '');
  const [note, setNote] = useState(params.note ?? '');
  const [bill, setBill] = useState<BillAttachmentValue>({
    billUri: params.billUri ?? '',
    billName: params.billName ?? '',
    billMime: params.billMime ?? '',
  });
  const [entryDate, setEntryDate] = useState(() => {
    if (params.date) {
      const parsed = new Date(params.date);
      if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
    }
    return new Date().toISOString();
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const buttonVariant: 'primary' | 'give' | 'get' = isCashbook
    ? cashTxType === 'out'
      ? 'give'
      : 'get'
    : isSupplier
      ? partyTxType === 'got'
        ? 'give'
        : 'get'
      : partyTxType === 'gave'
        ? 'give'
        : 'get';

  const title = isEditing
    ? isCashbook
      ? t('editCashbookEntry')
      : t('editLedgerEntry', { name: party?.name ?? t('partyLedger') })
    : isCashbook
      ? cashTxType === 'in'
        ? t('cashInEntry')
        : t('cashOutEntry')
      : isSupplier
        ? partyTxType === 'got'
          ? t('purchaseFromSupplierTitle', {
              name: party?.name ?? t('supplierLabel'),
            })
          : t('paymentToSupplierTitle', {
              name: party?.name ?? t('supplierLabel'),
            })
        : partyTxType === 'gave'
          ? t('youGaveTo', { name: party?.name ?? t('customerLabel') })
          : t('youGotFrom', { name: party?.name ?? t('customerLabel') });

  const partyDirectionHint = isSupplier
    ? partyTxType === 'got'
      ? t('hintSupplierPurchase')
      : t('hintSupplierPayment')
    : partyTxType === 'gave'
      ? t('hintCustomerGave')
      : t('hintCustomerGot');

  const navigateBackSafely = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (party) {
      router.replace({ pathname: '/party/[id]', params: { id: party.id } });
    } else if (isSupplier) {
      router.replace({
        pathname: '/(tabs)/parties',
        params: { segment: 'supplier' },
      });
    } else {
      router.replace('/(tabs)/parties');
    }
  };

  const handleSave = async () => {
    const numericAmount = Number(amount);
    if (!amount.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError(t('errAmountGreaterZero'));
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      if (isCashbook) {
        if (isEditing && params.entryId) {
          await paymentsRepo.update(user.id, params.entryId, {
            type: cashTxType,
            amount: numericAmount,
            note: note.trim(),
            paymentMode: paymentMethod,
            date: entryDate,
          });
        } else {
          await paymentsRepo.create(user.id, {
            type: cashTxType,
            amount: numericAmount,
            note: note.trim(),
            paymentMode: paymentMethod,
            date: entryDate,
          });
        }
        await refreshLedger();
        navigateBackSafely();
        return;
      }

      if (!party) {
        setError(isSupplier ? t('errSelectSupplier') : t('errSelectCustomer'));
        return;
      }

      if (isEditing && params.entryId) {
        await transactionsRepo.update(user.id, params.entryId, {
          type: partyTxType,
          amount: numericAmount,
          paymentMethod,
          note: note.trim(),
          date: entryDate,
          siteId: selectedSiteId,
          billUri: bill.billUri,
          billName: bill.billName,
          billMime: bill.billMime,
        });
      } else {
        await transactionsRepo.create(user.id, {
          partyId: party.id,
          type: partyTxType,
          amount: numericAmount,
          paymentMethod,
          note: note.trim(),
          date: entryDate,
          siteId: selectedSiteId,
          billUri: bill.billUri,
          billName: bill.billName,
          billMime: bill.billMime,
        });
      }

      await refreshLedger();
      navigateBackSafely();
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errUnableSaveEntry'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={title}
        subtitle={
          isCashbook
            ? t('dailyCashRegister')
            : isSupplier
              ? t('supplierLedgerSub')
              : t('customerLedgerEntrySub')
        }
        showBack
        fallbackHref={
          party
            ? { pathname: '/party/[id]', params: { id: party.id } }
            : isSupplier
              ? {
                  pathname: '/(tabs)/parties',
                  params: { segment: 'supplier' },
                }
              : '/(tabs)/parties'
        }
      />

      <KeyboardShiftScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.five) },
        ]}>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          {!isCashbook && !params.partyId ? (
            <CustomerDropdown
              label={
                isSupplier
                  ? t('selectSupplierLabel')
                  : t('selectCustomerLabel')
              }
              partyType={isSupplier ? 'supplier' : 'customer'}
              customers={isSupplier ? suppliers : customers}
              selectedCustomerId={selectedPartyId}
              onSelect={(id) => {
                setSelectedPartyId(id);
                setError('');
              }}
            />
          ) : null}

          {isCashbook ? (
            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => setCashTxType('in')}
                style={[
                  styles.toggleBtn,
                  {
                    backgroundColor:
                      cashTxType === 'in' ? theme.getLight : theme.background,
                    borderColor: cashTxType === 'in' ? theme.get : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.toggleText,
                    { color: cashTxType === 'in' ? theme.get : theme.textSecondary },
                  ]}>
                  {t('cashInPlus')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setCashTxType('out')}
                style={[
                  styles.toggleBtn,
                  {
                    backgroundColor:
                      cashTxType === 'out' ? theme.giveLight : theme.background,
                    borderColor: cashTxType === 'out' ? theme.give : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.toggleText,
                    { color: cashTxType === 'out' ? theme.give : theme.textSecondary },
                  ]}>
                  {t('cashOutMinus')}
                </Text>
              </Pressable>
            </View>
          ) : isSupplier ? (
            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => setPartyTxType('got')}
                style={[
                  styles.toggleBtn,
                  {
                    backgroundColor:
                      partyTxType === 'got' ? theme.giveLight : theme.background,
                    borderColor:
                      partyTxType === 'got' ? theme.give : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.toggleText,
                    {
                      color:
                        partyTxType === 'got' ? theme.give : theme.textSecondary,
                    },
                  ]}>
                  {t('purchaseBtn')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setPartyTxType('gave')}
                style={[
                  styles.toggleBtn,
                  {
                    backgroundColor:
                      partyTxType === 'gave' ? theme.getLight : theme.background,
                    borderColor:
                      partyTxType === 'gave' ? theme.get : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.toggleText,
                    {
                      color:
                        partyTxType === 'gave' ? theme.get : theme.textSecondary,
                    },
                  ]}>
                  {t('paymentBtn')}
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.toggleRow}>
              <Pressable
                onPress={() => setPartyTxType('gave')}
                style={[
                  styles.toggleBtn,
                  {
                    backgroundColor:
                      partyTxType === 'gave' ? theme.giveLight : theme.background,
                    borderColor:
                      partyTxType === 'gave' ? theme.give : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.toggleText,
                    {
                      color:
                        partyTxType === 'gave'
                          ? theme.give
                          : theme.textSecondary,
                    },
                  ]}>
                  {t('youGave')} ₹
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setPartyTxType('got')}
                style={[
                  styles.toggleBtn,
                  {
                    backgroundColor:
                      partyTxType === 'got' ? theme.getLight : theme.background,
                    borderColor:
                      partyTxType === 'got' ? theme.get : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.toggleText,
                    {
                      color:
                        partyTxType === 'got' ? theme.get : theme.textSecondary,
                    },
                  ]}>
                  {t('youGot')} ₹
                </Text>
              </Pressable>
            </View>
          )}

          {!isCashbook ? (
            <View
              style={[
                styles.hintBox,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}>
              <Text style={[styles.hintText, { color: theme.textSecondary }]}>
                {partyDirectionHint}
              </Text>
            </View>
          ) : null}

          <DatePickerField
            label={t('entryDate')}
            valueIso={entryDate}
            onChangeIso={setEntryDate}
          />

          <AmountWithBillInput
            label={t('amountAndAttachmentOptional')}
            amount={amount}
            onChangeAmount={setAmount}
            bill={bill}
            onChangeBill={setBill}
          />

          <View style={styles.methodSection}>
            <Text style={[styles.methodLabel, { color: theme.text }]}>
              {t('paymentMethod')}
            </Text>
            <View style={styles.methodWrap}>
              {PAYMENT_METHODS.map((item) => {
                const active = paymentMethod === item.key;
                return (
                  <Pressable
                    key={item.key}
                    onPress={() => setPaymentMethod(item.key)}
                    style={[
                      styles.methodChip,
                      {
                        backgroundColor: active
                          ? theme.primaryLight
                          : theme.background,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.methodChipText,
                        { color: active ? theme.primary : theme.textSecondary },
                      ]}>
                      {formatPaymentMethod(item.key, language)}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <FormInput
            label={t('detailsNoteOptional')}
            placeholder={
              isSupplier
                ? t('supplierNotePlaceholder')
                : t('customerNotePlaceholder')
            }
            value={note}
            onChangeText={setNote}
          />

          {!isCashbook ? (
            <SiteDropdown
              label={t('selectSiteOptionalLabel')}
              sites={sites}
              selectedSiteId={selectedSiteId}
              allowClear
              onSelect={setSelectedSiteId}
              onClear={() => setSelectedSiteId('')}
            />
          ) : null}

          {error ? (
            <Text style={[styles.error, { color: theme.give }]}>{error}</Text>
          ) : null}

          <PrimaryButton
            title={
              isSubmitting
                ? t('saving')
                : isEditing
                  ? t('saveChanges')
                  : isSupplier
                    ? partyTxType === 'got'
                      ? t('savePurchase')
                      : t('savePayment')
                    : t('saveEntry')
            }
            variant={buttonVariant}
            onPress={handleSave}
            disabled={isSubmitting}
          />
        </View>
      </KeyboardShiftScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  card: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Spacing.three,
  },
  toggleBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 12,
    alignItems: 'center',
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '700',
  },
  hintBox: {
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: Spacing.three,
  },
  hintText: {
    fontSize: 12,
    lineHeight: 18,
  },
  methodSection: {
    marginBottom: Spacing.three,
  },
  methodLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  methodWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  methodChip: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  methodChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  error: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: Spacing.two,
  },
});
