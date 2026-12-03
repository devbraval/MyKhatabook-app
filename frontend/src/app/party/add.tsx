import { Redirect, useRouter } from 'expo-router';
import React, { useState } from 'react';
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
import { partiesRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { PartyType, PaymentMethod, TransactionType } from '@/types/khatabook';
import { PAYMENT_METHODS } from '@/utils/format';

export default function AddPartyScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user, isAuthenticated } = useAuth();
  const { refreshLedger } = useLedger();

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [partyType, setPartyType] = useState<PartyType>('customer');
  const [openingBalance, setOpeningBalance] = useState('');
  const [openingType, setOpeningType] = useState<TransactionType>('gave');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('cash');
  const [openingDate, setOpeningDate] = useState(() => new Date().toISOString());
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSelectPartyType = (nextType: PartyType) => {
    setPartyType(nextType);
    setOpeningType('gave');
  };

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const hasOpening = Number(openingBalance) > 0;

  const handleSave = async () => {
    if (!name.trim()) {
      setError('Party name is required.');
      return;
    }
    const cleanedPhone = phone.replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }

    const parsedOpening = Number(openingBalance);
    if (openingBalance.trim() && (Number.isNaN(parsedOpening) || parsedOpening < 0)) {
      setError('Opening amount must be a valid positive number.');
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
        openingType:
          parsedOpening > 0
            ? partyType === 'supplier'
              ? 'gave'
              : openingType
            : undefined,
        paymentMethod: parsedOpening > 0 ? paymentMethod : undefined,
        openingDate: parsedOpening > 0 ? openingDate : undefined,
      });

      await refreshLedger();
      router.replace({ pathname: '/party/[id]', params: { id: party.id } });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save party.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Add Party"
        subtitle="Customer or Supplier"
        showBack
        fallbackHref="/(tabs)/parties"
      />

      <KeyboardShiftScrollView
        contentContainerStyle={styles.scrollContent}>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.typeLabel, { color: theme.text }]}>Party Type</Text>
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
                      style={[
                        styles.typeBtnText,
                        { color: active ? theme.primary : theme.textSecondary },
                      ]}>
                      {type === 'customer' ? 'Customer' : 'Supplier'}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <FormInput
              label="Party Name"
              placeholder={
                partyType === 'customer'
                  ? 'e.g. Ramesh Kirana Store'
                  : 'e.g. Priya Wholesale Suppliers'
              }
              value={name}
              onChangeText={setName}
            />

            <FormInput
              label="Mobile Number"
              prefix="+91"
              placeholder="10-digit mobile number"
              value={phone}
              onChangeText={setPhone}
              keyboardType="phone-pad"
              maxLength={10}
            />

            <FormInput
              label={
                partyType === 'supplier'
                  ? 'Opening Paid Amount (Optional)'
                  : 'Opening Balance (Optional)'
              }
              prefix="₹"
              placeholder="0"
              value={openingBalance}
              onChangeText={setOpeningBalance}
              keyboardType="numeric"
            />

            {hasOpening && partyType === 'customer' ? (
              <View style={styles.openingBlock}>
                <Text style={[styles.typeLabel, { color: theme.text }]}>
                  Opening Balance Direction
                </Text>
                <View style={styles.typeRow}>
                  <Pressable
                    onPress={() => setOpeningType('gave')}
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor:
                          openingType === 'gave' ? theme.getLight : theme.background,
                        borderColor:
                          openingType === 'gave' ? theme.get : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.typeBtnText,
                        {
                          color:
                            openingType === 'gave' ? theme.get : theme.textSecondary,
                        },
                      ]}>
                      You will get (Gave)
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={() => setOpeningType('got')}
                    style={[
                      styles.typeBtn,
                      {
                        backgroundColor:
                          openingType === 'got' ? theme.giveLight : theme.background,
                        borderColor:
                          openingType === 'got' ? theme.give : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.typeBtnText,
                        {
                          color:
                            openingType === 'got' ? theme.give : theme.textSecondary,
                        },
                      ]}>
                      You will give (Got)
                    </Text>
                  </Pressable>
                </View>
              </View>
            ) : null}

            {hasOpening ? (
              <View style={styles.openingBlock}>
                <Text style={[styles.typeLabel, { color: theme.text }]}>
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

                <DatePickerField
                  label="Opening Date"
                  valueIso={openingDate}
                  onChangeIso={setOpeningDate}
                />
              </View>
            ) : null}

            {error ? <Text style={[styles.error, { color: theme.give }]}>{error}</Text> : null}

            <PrimaryButton
              title={isSubmitting ? 'Saving...' : 'Save Party'}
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
