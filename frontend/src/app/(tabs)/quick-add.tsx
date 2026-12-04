import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import {
  AmountWithBillInput,
  type BillAttachmentValue,
} from '@/components/khatabook/AmountWithBillInput';
import { CustomerDropdown } from '@/components/khatabook/CustomerDropdown';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { SiteDropdown } from '@/components/khatabook/SiteDropdown';
import { AppIcon } from '@/components/ui/AppIcon';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { transactionsRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { PartyType, PaymentMethod, TransactionType } from '@/types/khatabook';
import {
  formatCurrency,
  formatPaymentMethod,
  PAYMENT_METHODS,
} from '@/utils/format';
import { isPositiveLedgerFlow } from '@/utils/ledgerAnalytics';

export default function QuickAddScreen() {
  const theme = useTheme();
  const { language, t } = useLanguage();
  const { user } = useAuth();
  const {
    customers,
    suppliers,
    sites,
    getPartyById,
    getPartyBalance,
    refreshLedger,
  } = useLedger();

  const [partyMode, setPartyMode] = useState<PartyType>('customer');
  const [selectedPartyId, setSelectedPartyId] = useState('');
  const [selectedSiteId, setSelectedSiteId] = useState('');
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString());
  const [amount, setAmount] = useState('');
  const [txType, setTxType] = useState<TransactionType>('gave');
  const [note, setNote] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [bill, setBill] = useState<BillAttachmentValue>({
    billUri: '',
    billName: '',
    billMime: '',
  });
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  const isSupplierMode = partyMode === 'supplier';
  const activeParty = selectedPartyId ? getPartyById(selectedPartyId) : undefined;
  const currentBalance = selectedPartyId ? getPartyBalance(selectedPartyId) : 0;

  const handleSelectPartyMode = (nextMode: PartyType) => {
    if (nextMode === partyMode) return;
    setPartyMode(nextMode);
    setSelectedPartyId('');
    setTxType(nextMode === 'supplier' ? 'got' : 'gave');
    setStatus(null);
  };

  const handleSave = async () => {
    if (!user) return;
    setStatus(null);

    if (!selectedPartyId) {
      setStatus({
        type: 'error',
        text: isSupplierMode ? t('errSelectSupplier') : t('errSelectCustomer'),
      });
      return;
    }

    const numericAmount = Number(amount);
    if (!amount.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setStatus({ type: 'error', text: t('errAmountGreaterZero') });
      return;
    }

    setIsSubmitting(true);
    try {
      await transactionsRepo.create(user.id, {
        partyId: selectedPartyId,
        type: txType,
        amount: numericAmount,
        paymentMethod,
        note: note.trim(),
        date: entryDate,
        siteId: selectedSiteId,
        billUri: bill.billUri,
        billName: bill.billName,
        billMime: bill.billMime,
      });

      const delta = txType === 'gave' ? numericAmount : -numericAmount;
      const nextBalance = currentBalance + delta;
      const partyName =
        activeParty?.name ??
        (isSupplierMode ? t('supplierLabel') : t('customerLabel'));

      const absFormatted = formatCurrency(nextBalance);
      const formattedNextBalance =
        nextBalance === 0
          ? `${t('settled')} (${absFormatted})`
          : isSupplierMode
            ? nextBalance > 0
              ? `${t('advancePaid')} ${absFormatted}`
              : `${t('youllGive')} ${absFormatted}`
            : nextBalance > 0
              ? `${t('youllGet')} ${absFormatted}`
              : `${t('youllGive')} ${absFormatted}`;

      setAmount('');
      setNote('');
      setBill({ billUri: '', billName: '', billMime: '' });
      setEntryDate(new Date().toISOString());
      await refreshLedger();

      setStatus({
        type: 'success',
        text: t('updatedCustomerBalance', {
          name: partyName,
          balance: formattedNextBalance,
        }),
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : t('errUnableSaveEntry'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('quickEntryTitle')}
        subtitle={t('quickEntrySub')}
      />

      <KeyboardShiftScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}>
        <View style={styles.container}>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <SiteDropdown
              label={t('selectSiteOptionalLabel')}
              sites={sites}
              selectedSiteId={selectedSiteId}
              onSelect={(id) => {
                setSelectedSiteId(id);
                setStatus(null);
              }}
              allowClear
              placeholder={t('noSiteSelected')}
            />

            <Text style={[styles.modeLabel, { color: theme.text }]}>
              {t('partyType')}
            </Text>
            <View
              style={[
                styles.segmentBar,
                { backgroundColor: theme.background, borderColor: theme.border },
              ]}>
              {(['customer', 'supplier'] as PartyType[]).map((mode) => {
                const active = partyMode === mode;
                const isSupp = mode === 'supplier';
                return (
                  <Pressable
                    key={mode}
                    onPress={() => handleSelectPartyMode(mode)}
                    style={[
                      styles.segmentBtn,
                      active && { backgroundColor: theme.primary },
                    ]}>
                    <AppIcon
                      name={isSupp ? 'supplier' : 'parties'}
                      size={16}
                      color={active ? theme.primaryText : theme.textSecondary}
                    />
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                      style={[
                        styles.segmentText,
                        {
                          color: active
                            ? theme.primaryText
                            : theme.textSecondary,
                        },
                      ]}>
                      {isSupp ? t('supplierLabel') : t('customerLabel')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <CustomerDropdown
              label={
                isSupplierMode
                  ? t('selectSupplierLabel')
                  : t('selectCustomerLabel')
              }
              partyType={partyMode}
              customers={isSupplierMode ? suppliers : customers}
              selectedCustomerId={selectedPartyId}
              allowClear
              onSelect={(id) => {
                setSelectedPartyId(id);
                setStatus(null);
              }}
            />

            <View style={styles.toggleRow}>
              {(isSupplierMode
                ? [
                    {
                      type: 'got' as TransactionType,
                      label: t('purchaseBtn'),
                      activeBg: theme.giveLight,
                      activeBorder: theme.give,
                      activeColor: theme.give,
                    },
                    {
                      type: 'gave' as TransactionType,
                      label: t('paymentBtn'),
                      activeBg: theme.getLight,
                      activeBorder: theme.get,
                      activeColor: theme.get,
                    },
                  ]
                : [
                    {
                      type: 'gave' as TransactionType,
                      label: t('youGaveBtn'),
                      activeBg: theme.giveLight,
                      activeBorder: theme.give,
                      activeColor: theme.give,
                    },
                    {
                      type: 'got' as TransactionType,
                      label: t('youGotBtn'),
                      activeBg: theme.getLight,
                      activeBorder: theme.get,
                      activeColor: theme.get,
                    },
                  ]
              ).map((btn) => {
                const active = txType === btn.type;
                return (
                  <Pressable
                    key={btn.type}
                    onPress={() => {
                      setTxType(btn.type);
                      setStatus(null);
                    }}
                    style={[
                      styles.toggleBtn,
                      {
                        backgroundColor: active
                          ? btn.activeBg
                          : theme.background,
                        borderColor: active ? btn.activeBorder : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.toggleText,
                        { color: active ? btn.activeColor : theme.textSecondary },
                      ]}>
                      {btn.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View
              style={[
                styles.directionHintBox,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}>
              <Text style={[styles.directionHintText, { color: theme.textSecondary }]}>
                {isSupplierMode
                  ? txType === 'got'
                    ? t('hintSupplierPurchase')
                    : t('hintSupplierPayment')
                  : txType === 'gave'
                    ? t('hintCustomerGave')
                    : t('hintCustomerGot')}
              </Text>
            </View>

            <DatePickerField
              label={t('dateLabel')}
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
                          {
                            color: active
                              ? theme.primary
                              : theme.textSecondary,
                          },
                        ]}>
                        {formatPaymentMethod(item.key, language)}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>
            </View>

            <FormInput
              label={t('noteOptionalLabel')}
              placeholder={t('siteNotePlaceholder')}
              value={note}
              onChangeText={setNote}
            />

            {status ? (
              <View
                style={[
                  styles.banner,
                  {
                    backgroundColor:
                      status.type === 'success'
                        ? theme.getLight
                        : theme.giveLight,
                    borderColor:
                      status.type === 'success' ? theme.get : theme.give,
                  },
                ]}>
                <Text
                  style={[
                    styles.bannerText,
                    {
                      color:
                        status.type === 'success' ? theme.get : theme.give,
                    },
                  ]}>
                  {status.text}
                </Text>
              </View>
            ) : null}

            <PrimaryButton
              title={isSubmitting ? t('saving') : t('save')}
              variant={
                isPositiveLedgerFlow(txType, partyMode) ? 'get' : 'give'
              }
              onPress={handleSave}
              disabled={isSubmitting}
            />
          </View>
        </View>
      </KeyboardShiftScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  modeLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 6,
  },
  segmentBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 4,
    gap: 4,
    marginBottom: Spacing.three,
  },
  segmentBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 8,
    paddingVertical: 10,
    borderRadius: Radius.sm,
  },
  segmentText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Spacing.three,
  },
  toggleBtn: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingHorizontal: 8,
    paddingVertical: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  toggleText: {
    fontSize: 14,
    fontWeight: '800',
    textAlign: 'center',
  },
  directionHintBox: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: Spacing.three,
  },
  directionHintText: {
    fontSize: 12,
    lineHeight: 17,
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
    paddingHorizontal: 13,
    paddingVertical: 7,
  },
  methodChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  banner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: Spacing.two,
  },
  bannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
});
