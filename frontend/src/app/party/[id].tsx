import {
  Redirect,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { TransactionRow } from '@/components/khatabook/TransactionRow';
import { AppIcon } from '@/components/ui/AppIcon';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLedger } from '@/context/LedgerContext';
import { partiesRepo, transactionsRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { Transaction } from '@/types/khatabook';
import { confirmAction } from '@/utils/confirm';
import { formatCurrency } from '@/utils/format';

export default function PartyDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();

  const { user, isAuthenticated } = useAuth();
  const {
    getPartyById,
    getPartyBalance,
    getPartyTransactions,
    isLoading,
    refreshLedger,
  } = useLedger();

  const [error, setError] = useState<string | null>(null);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/parties');
    }
  };

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const party = id ? getPartyById(id) : undefined;
  const balance = id ? getPartyBalance(id) : 0;
  const entries = id ? getPartyTransactions(id) : [];

  if (!party) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <ScreenHeader
          title="Party Ledger"
          showBack
          fallbackHref="/(tabs)/parties"
        />
        <View style={styles.missingBox}>
          <Text style={[styles.missingText, { color: theme.textSecondary }]}>
            {isLoading ? 'Loading party...' : error || 'Party not found.'}
          </Text>
          <PrimaryButton title="Go Back" onPress={handleGoBack} />
        </View>
      </View>
    );
  }

  const isSupplier = party.type === 'supplier';
  const isPositive = balance > 0;
  const isNegative = balance < 0;

  const balanceLabel = isSupplier
    ? isPositive
      ? 'Total Paid to Supplier'
      : isNegative
        ? 'You will give'
        : 'No payments yet'
    : isPositive
      ? 'You will get'
      : isNegative
        ? 'You will give'
        : 'Account settled';

  const balanceColor = isSupplier
    ? isPositive
      ? theme.primary
      : isNegative
        ? theme.give
        : theme.textSecondary
    : isPositive
      ? theme.get
      : isNegative
        ? theme.give
        : theme.textSecondary;

  const handleCall = () => {
    Linking.openURL(`tel:${party.phone}`).catch(() => {});
  };

  const handleDeleteParty = () => {
    confirmAction(
      'Delete Party',
      `Delete ${party.name} and all their transactions?`,
      async () => {
        try {
          await partiesRepo.remove(user.id, party.id);
          await refreshLedger();
          router.replace('/(tabs)/parties');
        } catch (err) {
          setError(
            err instanceof Error ? err.message : 'Failed to delete party.'
          );
        }
      }
    );
  };

  const handleEditTx = (tx: Transaction) => {
    router.push({
      pathname: '/transaction/add',
      params: {
        mode: 'party',
        partyId: party.id,
        entryId: tx.id,
        type: tx.type,
        amount: String(tx.amount),
        paymentMethod: tx.paymentMethod ?? 'cash',
        note: tx.note ?? '',
        date: tx.date,
      },
    });
  };

  const handleDeleteTx = (txId: string) => {
    confirmAction(
      'Delete Entry',
      'Remove this transaction from the ledger?',
      async () => {
        try {
          await transactionsRepo.remove(user.id, txId);
          await refreshLedger();
        } catch (err) {
          setError(
            err instanceof Error
              ? err.message
              : 'Failed to delete transaction.'
          );
        }
      }
    );
  };

  const subtitleHint = isSupplier
    ? 'Record payments made to this supplier with payment method'
    : 'You Gave = credit given to customer • You Got = payment received';

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={party.name}
        subtitle={`${isSupplier ? 'Supplier' : 'Customer'} • +91 ${party.phone}`}
        showBack
        fallbackHref="/(tabs)/parties"
        rightElement={
          <View style={styles.headerActions}>
            <Pressable
              onPress={handleCall}
              accessibilityRole="button"
              accessibilityLabel="Call party"
              hitSlop={8}
              style={[styles.iconBtn, { backgroundColor: theme.primaryLight }]}>
              <AppIcon name="phone" size={18} color={theme.primary} />
            </Pressable>
            <Pressable
              onPress={handleDeleteParty}
              accessibilityRole="button"
              accessibilityLabel="Delete party"
              hitSlop={8}
              style={[styles.iconBtn, { backgroundColor: theme.giveLight }]}>
              <AppIcon name="delete" size={18} color={theme.give} />
            </Pressable>
          </View>
        }
      />

      <View style={styles.body}>
        <View
          style={[
            styles.balanceCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.balanceLeft}>
            <Text style={[styles.balanceLabel, { color: theme.textSecondary }]}>
              {balanceLabel}
            </Text>
            <Text style={[styles.hintSub, { color: theme.textSecondary }]}>
              {subtitleHint}
            </Text>
          </View>
          <Text style={[styles.balanceAmount, { color: balanceColor }]}>
            {formatCurrency(balance)}
          </Text>
        </View>

        {error ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: theme.giveLight, borderColor: theme.give },
            ]}>
            <Text style={[styles.errorBannerText, { color: theme.give }]}>{error}</Text>
          </View>
        ) : null}

        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshLedger}
              tintColor={theme.primary}
            />
          }
          renderItem={({ item }) => (
            <TransactionRow
              transaction={item}
              partyType={party.type}
              onEdit={handleEditTx}
              onDelete={handleDeleteTx}
            />
          )}
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {isSupplier
                  ? 'No payments recorded yet. Tap YOU PAID ₹ below.'
                  : 'No transactions yet. Tap below to record an entry.'}
              </Text>
            </View>
          }
        />
      </View>

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
            paddingBottom: Math.max(insets.bottom, Spacing.two) + 6,
          },
        ]}>
        <View style={styles.bottomInner}>
          {isSupplier ? (
            <PrimaryButton
              title="YOU PAID ₹"
              variant="primary"
              style={styles.actionBtn}
              onPress={() =>
                router.push({
                  pathname: '/transaction/add',
                  params: { mode: 'party', partyId: party.id, type: 'gave' },
                })
              }
            />
          ) : (
            <>
              <PrimaryButton
                title="YOU GAVE ₹"
                variant="give"
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: { mode: 'party', partyId: party.id, type: 'gave' },
                  })
                }
              />
              <PrimaryButton
                title="YOU GOT ₹"
                variant="get"
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: { mode: 'party', partyId: party.id, type: 'got' },
                  })
                }
              />
            </>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.three,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  balanceLeft: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  hintSub: {
    fontSize: 11,
    marginTop: 2,
  },
  balanceAmount: {
    fontSize: 22,
    fontWeight: '800',
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorBannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    gap: 10,
    paddingBottom: Spacing.four,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.four,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingTop: Spacing.two + 4,
    paddingHorizontal: Spacing.three,
  },
  bottomInner: {
    flexDirection: 'row',
    gap: Spacing.two + 4,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  actionBtn: {
    flex: 1,
  },
  missingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  missingText: {
    fontSize: 16,
  },
});
