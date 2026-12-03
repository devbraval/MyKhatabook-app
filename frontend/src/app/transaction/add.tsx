import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLedger } from '@/context/LedgerContext';
import { paymentsRepo, transactionsRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { CashbookType, PaymentMethod, TransactionType } from '@/types/khatabook';
import { PAYMENT_METHODS } from '@/utils/format';

function normalizeMethodParam(value?: string): PaymentMethod {
  if (!value) return 'cash';
  if (value === 'online') return 'upi';
  const match = PAYMENT_METHODS.find((m) => m.key === value);
  return match ? match.key : 'cash';
}

export default function AddTransactionScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{
    mode?: string;
    partyId?: string;
    entryId?: string;
    type?: string;
    amount?: string;
    paymentMethod?: string;
    note?: string;
    date?: string;
  }>();

  const { user, isAuthenticated } = useAuth();
  const { getPartyById, refreshLedger } = useLedger();

  const isEditing = Boolean(params.entryId);
  const isCashbook = params.mode === 'cashbook';
  const party = params.partyId ? getPartyById(params.partyId) : undefined;
  const isSupplier = party?.type === 'supplier';

  const initialPartyType: TransactionType = isSupplier
    ? 'gave'
    : params.type === 'got'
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
  const [entryDate, setEntryDate] = useState(() => {
    if (params.date) {
      const parsed = new Date(params.date);
      if (!Number.isNaN(parsed.getTime())) return parsed.toISOString();
    }
    return new Date().toISOString();
  });
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isSupplier) {
      setPartyTxType('gave');
    }
  }, [isSupplier]);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const buttonVariant: 'primary' | 'give' | 'get' = isCashbook
    ? cashTxType === 'out'
      ? 'give'
      : 'get'
    : isSupplier
      ? 'primary'
      : partyTxType === 'gave'
        ? 'give'
        : 'get';

  const title = isEditing
    ? isCashbook
      ? 'Edit Cashbook Entry'
      : `Edit ${party?.name ?? 'Ledger'} Entry`
    : isCashbook
      ? cashTxType === 'in'
        ? 'Cash In Entry'
        : 'Cash Out Entry'
      : isSupplier
        ? `Pay ${party?.name ?? 'Supplier'}`
        : partyTxType === 'gave'
          ? `You Gave to ${party?.name ?? 'Customer'}`
          : `You Got from ${party?.name ?? 'Customer'}`;

  const partyDirectionHint = isSupplier
    ? 'Recording payment made to this supplier.'
    : partyTxType === 'gave'
      ? 'Credit or goods given to customer -> increases "You will get".'
      : 'Payment received from customer -> reduces "You will get".';

  const navigateBackSafely = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (isCashbook) {
      router.replace('/(tabs)/cashbook');
    } else if (party) {
      router.replace({ pathname: '/party/[id]', params: { id: party.id } });
    } else {
      router.replace('/(tabs)/parties');
    }
  };

  const handleSave = async () => {
    const numericAmount = Number(amount);
    if (!amount.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setError('Please enter an amount greater than 0.');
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
        setError('Party not found.');
        return;
      }

      const finalType: TransactionType = isSupplier ? 'gave' : partyTxType;
      if (isEditing && params.entryId) {
        await transactionsRepo.update(user.id, params.entryId, {
          type: finalType,
          amount: numericAmount,
          paymentMethod,
          note: note.trim(),
          date: entryDate,
        });
      } else {
        await transactionsRepo.create(user.id, {
          partyId: party.id,
          type: finalType,
          amount: numericAmount,
          paymentMethod,
          note: note.trim(),
          date: entryDate,
        });
      }

      await refreshLedger();
      navigateBackSafely();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save entry.');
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
            ? 'Daily cash register'
            : isSupplier
              ? 'Supplier payment (You Paid)'
              : 'Customer ledger entry'
        }
        showBack
        fallbackHref={
          isCashbook
            ? '/(tabs)/cashbook'
            : party
              ? { pathname: '/party/[id]', params: { id: party.id } }
              : '/(tabs)/parties'
        }
      />

      <KeyboardShiftScrollView
        contentContainerStyle={styles.scrollContent}>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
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
                    Cash In (+)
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
                    Cash Out (-)
                  </Text>
                </Pressable>
              </View>
            ) : !isSupplier ? (
              <View style={styles.toggleRow}>
                <Pressable
                  onPress={() => setPartyTxType('gave')}
                  style={[
                    styles.toggleBtn,
                    {
                      backgroundColor:
                        partyTxType === 'gave' ? theme.giveLight : theme.background,
                      borderColor: partyTxType === 'gave' ? theme.give : theme.border,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.toggleText,
                      {
                        color:
                          partyTxType === 'gave' ? theme.give : theme.textSecondary,
                      },
                    ]}>
                    You Gave ₹
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => setPartyTxType('got')}
                  style={[
                    styles.toggleBtn,
                    {
                      backgroundColor:
                        partyTxType === 'got' ? theme.getLight : theme.background,
                      borderColor: partyTxType === 'got' ? theme.get : theme.border,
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
                    You Got ₹
                  </Text>
                </Pressable>
              </View>
            ) : null}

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

            <FormInput
              label="Amount"
              prefix="₹"
              placeholder="0"
              value={amount}
              onChangeText={setAmount}
              keyboardType="numeric"
              autoFocus
            />

            <View style={styles.methodSection}>
              <Text style={[styles.methodLabel, { color: theme.text }]}>
                Payment Method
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
                        {item.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <DatePickerField
              label="Entry Date"
              valueIso={entryDate}
              onChangeIso={setEntryDate}
            />

            <FormInput
              label="Details / Note (Optional)"
              placeholder={
                isSupplier
                  ? 'e.g. Stock bill payment, invoice #12'
                  : 'e.g. Bill #104, groceries, advance'
              }
              value={note}
              onChangeText={setNote}
            />

            {error ? <Text style={[styles.error, { color: theme.give }]}>{error}</Text> : null}

            <PrimaryButton
              title={
                isSubmitting
                  ? 'Saving...'
                  : isEditing
                    ? 'Save Changes'
                    : isSupplier
                      ? 'Save Payment (You Paid)'
                      : 'Save Entry'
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
  flex: {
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
