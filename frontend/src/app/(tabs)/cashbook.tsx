import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { SummaryCard } from '@/components/khatabook/SummaryCard';
import { AppIcon } from '@/components/ui/AppIcon';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLedger } from '@/context/LedgerContext';
import { paymentsRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { CashbookEntry } from '@/types/khatabook';
import { confirmAction } from '@/utils/confirm';
import {
  formatCurrency,
  formatPaymentMethod,
  formatShortDate,
} from '@/utils/format';

export default function CashbookScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { cashbookEntries, cashbookTotals, isLoading, refreshLedger } =
    useLedger();

  const [error, setError] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  const handleEditEntry = (item: CashbookEntry) => {
    router.push({
      pathname: '/transaction/add',
      params: {
        mode: 'cashbook',
        entryId: item.id,
        type: item.type,
        amount: String(item.amount),
        paymentMethod: item.paymentMode === 'online' ? 'upi' : item.paymentMode,
        note: item.note ?? '',
        date: item.date,
      },
    });
  };

  const handleDeleteEntry = (entryId: string) => {
    confirmAction(
      'Delete Cashbook Entry',
      'Remove this entry from cashbook?',
      async () => {
        if (!user) return;
        try {
          await paymentsRepo.remove(user.id, entryId);
          await refreshLedger();
        } catch (err) {
          setError(
            err instanceof Error ? err.message : 'Failed to delete entry.'
          );
        }
      }
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Cashbook"
        subtitle={`Net Cash in Hand: ${formatCurrency(cashbookTotals.netCash)}`}
      />

      <View style={styles.body}>
        <SummaryCard
          leftLabel="Total Cash In"
          leftAmount={cashbookTotals.totalIn}
          leftTone="get"
          rightLabel="Total Cash Out"
          rightAmount={cashbookTotals.totalOut}
          rightTone="give"
        />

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
          data={cashbookEntries}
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
          renderItem={({ item }) => {
            const isIn = item.type === 'in';
            return (
              <View
                style={[
                  styles.entryCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <View style={styles.entryLeft}>
                  <Text style={[styles.entryNote, { color: theme.text }]}>
                    {item.note || (isIn ? 'Cash In' : 'Cash Out')}
                  </Text>
                  <Text style={[styles.entryMeta, { color: theme.textSecondary }]}>
                    {formatShortDate(item.date)} • {formatPaymentMethod(item.paymentMode)}
                  </Text>
                </View>

                <View style={styles.entryRight}>
                  <View
                    style={[
                      styles.amountBadge,
                      { backgroundColor: isIn ? theme.getLight : theme.giveLight },
                    ]}>
                    <Text
                      style={[
                        styles.amountText,
                        { color: isIn ? theme.get : theme.give },
                      ]}>
                      {isIn ? '+' : '-'} {formatCurrency(item.amount)}
                    </Text>
                  </View>

                  <Pressable
                    onPress={() => handleEditEntry(item)}
                    accessibilityRole="button"
                    accessibilityLabel="Edit cashbook entry"
                    hitSlop={10}
                    style={({ pressed }) => [
                      styles.deleteBtn,
                      { opacity: pressed ? 0.5 : 1 },
                    ]}>
                    <AppIcon name="edit" size={18} color={theme.primary} />
                  </Pressable>

                  <Pressable
                    onPress={() => handleDeleteEntry(item.id)}
                    accessibilityRole="button"
                    accessibilityLabel="Delete cashbook entry"
                    hitSlop={10}
                    style={({ pressed }) => [
                      styles.deleteBtn,
                      { opacity: pressed ? 0.5 : 1 },
                    ]}>
                    <AppIcon name="delete" size={18} color={theme.textSecondary} />
                  </Pressable>
                </View>
              </View>
            );
          }}
        />

        <View
          style={[
            styles.bottomActions,
            { backgroundColor: theme.surface, borderTopColor: theme.border },
          ]}>
          <PrimaryButton
            title="CASH IN"
            variant="get"
            style={styles.actionBtn}
            onPress={() =>
              router.push({
                pathname: '/transaction/add',
                params: { mode: 'cashbook', type: 'in' },
              })
            }
          />
          <PrimaryButton
            title="CASH OUT"
            variant="give"
            style={styles.actionBtn}
            onPress={() =>
              router.push({
                pathname: '/transaction/add',
                params: { mode: 'cashbook', type: 'out' },
              })
            }
          />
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
    paddingBottom: Spacing.three,
  },
  entryCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  entryLeft: {
    flex: 1,
    gap: 4,
  },
  entryNote: {
    fontSize: 15,
    fontWeight: '600',
  },
  entryMeta: {
    fontSize: 12,
  },
  entryRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  amountBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
  },
  amountText: {
    fontSize: 15,
    fontWeight: '700',
  },
  deleteBtn: {
    padding: 6,
  },
  bottomActions: {
    flexDirection: 'row',
    gap: Spacing.two + 4,
    paddingVertical: Spacing.two + 4,
    borderTopWidth: 1,
  },
  actionBtn: {
    flex: 1,
  },
});
