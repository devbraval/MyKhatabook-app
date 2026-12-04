import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { partiesRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { PartyType, PaymentMethod, TransactionType } from '@/types/khatabook';
import { formatPaymentMethod, PAYMENT_METHODS } from '@/utils/format';

export default function AddPartyScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ type?: string }>();
  const { language, t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { refreshLedger } = useLedger();

  const initialType: PartyType =
    params.type === 'supplier' ? 'supplier' : 'customer';

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [partyType, setPartyType] = useState<PartyType>(initialType);
  const [openingBalance, setOpeningBalance] = useState('');
  const [openingType, setOpeningType] = useState<TransactionType>(() =>
    initialType === 'supplier' ? 'got' : 'gave'
  );
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [openingDate, setOpeningDate] = useState(() => new Date().toISOString());
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectPartyType = (nextType: PartyType) => {
    setPartyType(nextType);
    setOpeningType(nextType === 'supplier' ? 'got' : 'gave');
  };

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const hasOpening = Number(openingBalance) > 0;

  const handleSave = async () => {
    if (!name.trim()) {
      setError(t('errPartyNameRequired'));
      return;
    }
    const cleanedPhone = phone.replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      setError(t('errValidPhone'));
      return;
    }

    const parsedOpening = Number(openingBalance);
    if (
      openingBalance.trim() &&
      (Number.isNaN(parsedOpening) || parsedOpening < 0)
    ) {
      setError(t('errOpeningAmountPositive'));
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      const { party } = await partiesRepo.create(user.id, {
        name: name.trim(),
        phone: cleanedPhone,
        type: partyType,
        openingBalance: parsedOpening > 0 ? parsedOpening : undefined,
        openingType: parsedOpening > 0 ? openingType : undefined,
        paymentMethod: parsedOpening > 0 ? paymentMethod : undefined,
        openingDate: parsedOpening > 0 ? openingDate : undefined,
      });

      await refreshLedger();
      router.replace({ pathname: '/party/[id]', params: { id: party.id } });
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errUnableSaveParty'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={partyType === 'supplier' ? t('addSupplier') : t('addCustomer')}
        subtitle={
          partyType === 'supplier'
            ? t('supplierLedgerSub')
            : t('customerLedgerSub')
        }
        showBack
        fallbackHref={
          partyType === 'supplier'
            ? { pathname: '/(tabs)/parties', params: { segment: 'supplier' } }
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
            <Text style={[styles.typeLabel, { color: theme.text }]}>
              {t('partyType')}
            </Text>
            <View style={styles.typeRow}>
              {(['customer', 'supplier'] as PartyType[]).map((type) => {
                const active = partyType === type;
                return (
                  <Pressable
                    key={type}
                    onPress={() => handleSelectPartyType(type)}
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor: active ? theme.primaryLight : theme.background,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.78}
                      style={[
                        styles.typeBtnText,
                        { color: active ? theme.primary : theme.textSecondary },
                      ]}>
                      {type === 'customer' ? t('customerLabel') : t('supplierLabel')}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <FormInput
              label={t('partyName')}
              placeholder={
                partyType === 'customer'
                  ? t('customerNamePlaceholder')
                  : t('supplierNamePlaceholder')
              }
              value={name}
              onChangeText={setName}
            />

            <FormInput
              label={t('mobileNumber')}
              prefix="+91"
              placeholder={t('tenDigitPlaceholder')}
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={10}
            />

            <FormInput
              label={t('openingBalanceOptional')}
              prefix="₹"
              placeholder="0"
              value={openingBalance}
              onChangeText={setOpeningBalance}
              keyboardType="numeric"
            />

            {hasOpening ? (
              <View style={styles.openingBlock}>
                <Text style={[styles.typeLabel, { color: theme.text }]}>
                  {t('openingBalanceDirection')}
                </Text>
                <View style={styles.typeRow}>
                  <Pressable
                    onPress={() =>
                      setOpeningType(partyType === 'supplier' ? 'got' : 'gave')
                    }
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor:
                          (partyType === 'supplier'
                            ? openingType === 'got'
                            : openingType === 'gave')
                            ? partyType === 'supplier'
                              ? theme.giveLight
                              : theme.getLight
                            : theme.background,
                        borderColor:
                          (partyType === 'supplier'
                            ? openingType === 'got'
                            : openingType === 'gave')
                            ? partyType === 'supplier'
                              ? theme.give
                              : theme.get
                            : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.typeBtnText,
                        {
                          color:
                            (partyType === 'supplier'
                              ? openingType === 'got'
                              : openingType === 'gave')
                              ? partyType === 'supplier'
                                ? theme.give
                                : theme.get
                              : theme.textSecondary,
                        },
                      ]}>
                      {partyType === 'supplier'
                        ? t('openingPurchaseOwe')
                        : t('youWillGetGave')}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() =>
                      setOpeningType(partyType === 'supplier' ? 'gave' : 'got')
                    }
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor:
                          (partyType === 'supplier'
                            ? openingType === 'gave'
                            : openingType === 'got')
                            ? partyType === 'supplier'
                              ? theme.getLight
                              : theme.giveLight
                            : theme.background,
                        borderColor:
                          (partyType === 'supplier'
                            ? openingType === 'gave'
                            : openingType === 'got')
                            ? partyType === 'supplier'
                              ? theme.get
                              : theme.give
                            : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.typeBtnText,
                        {
                          color:
                            (partyType === 'supplier'
                              ? openingType === 'gave'
                              : openingType === 'got')
                              ? partyType === 'supplier'
                                ? theme.get
                                : theme.give
                              : theme.textSecondary,
                        },
                      ]}>
                      {partyType === 'supplier'
                        ? t('openingPaymentAdvance')
                        : t('youWillGiveGot')}
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {hasOpening ? (
              <View style={styles.openingBlock}>
                <Text style={[styles.typeLabel, { color: theme.text }]}>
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

                <DatePickerField
                  label={t('openingDate')}
                  valueIso={openingDate}
                  onChangeIso={setOpeningDate}
                />
              </View>
            ) : null}

            {error ? <Text style={[styles.error, { color: theme.give }]}>{error}</Text> : null}

            <PrimaryButton
              title={isSubmitting ? t('saving') : t('saveParty')}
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
  typeLabel: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  typeRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Spacing.three,
  },
  typeBtn: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: 8,
    alignItems: 'center',
  },
  typeBtnText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  openingBlock: {
    marginTop: 2,
    marginBottom: Spacing.two,
  },
  methodWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.two,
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
