import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PartyType, Transaction } from '@/types/khatabook';
import {
  formatCurrency,
  formatPaymentMethod,
  formatShortDate,
} from '@/utils/format';

interface TransactionRowProps {
  transaction: Transaction;
  partyType?: PartyType;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (id: string) => void;
}

export function TransactionRow({
  transaction,
  partyType = 'customer',
  onEdit,
  onDelete,
}: TransactionRowProps) {
  const theme = useTheme();
  const isGave = transaction.type === 'gave';
  const isSupplier = partyType === 'supplier';

  const pillLabel = isSupplier
    ? 'You Paid'
    : isGave
      ? 'You Gave'
      : 'You Got';

  const fallbackNote = isSupplier
    ? 'Payment made to supplier'
    : isGave
      ? 'Credit given'
      : 'Payment received';

  const isNegativeImpact = isSupplier ? false : isGave;
  const pillBg = isSupplier
    ? theme.primaryLight
    : isNegativeImpact
      ? theme.giveLight
      : theme.getLight;
  const pillColor = isSupplier
    ? theme.primary
    : isNegativeImpact
      ? theme.give
      : theme.get;

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}>
      <View style={styles.left}>
        <View style={styles.metaRow}>
          <Text style={[styles.date, { color: theme.textSecondary }]}>
            {formatShortDate(transaction.date)}
          </Text>
          <View
            style={[
              styles.methodChip,
              { backgroundColor: theme.backgroundElement },
            ]}>
            <Text style={[styles.methodText, { color: theme.textSecondary }]}>
              {formatPaymentMethod(transaction.paymentMethod)}
            </Text>
          </View>
        </View>
        <Text style={[styles.note, { color: theme.text }]} numberOfLines={2}>
          {transaction.note || fallbackNote}
        </Text>
      </View>

      <View style={styles.right}>
        <View style={[styles.pill, { backgroundColor: pillBg }]}>
          <Text style={[styles.pillLabel, { color: pillColor }]}>{pillLabel}</Text>
          <Text style={[styles.amount, { color: pillColor }]}>
            {formatCurrency(transaction.amount)}
          </Text>
        </View>

        {onEdit ? (
          <Pressable
            onPress={() => onEdit(transaction)}
            accessibilityRole="button"
            accessibilityLabel="Edit transaction"
            hitSlop={10}
            style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.5 : 1 }]}>
            <AppIcon name="edit" size={18} color={theme.primary} />
          </Pressable>
        ) : null}

        {onDelete ? (
          <Pressable
            onPress={() => onDelete(transaction.id)}
            accessibilityRole="button"
            accessibilityLabel="Delete transaction"
            hitSlop={10}
            style={({ pressed }) => [styles.actionBtn, { opacity: pressed ? 0.5 : 1 }]}>
            <AppIcon name="delete" size={18} color={theme.textSecondary} />
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  left: {
    flex: 1,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  date: {
    fontSize: 12,
    fontWeight: '500',
  },
  methodChip: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  methodText: {
    fontSize: 10,
    fontWeight: '700',
  },
  note: {
    fontSize: 14,
    fontWeight: '500',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.sm,
    alignItems: 'flex-end',
  },
  pillLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  amount: {
    fontSize: 15,
    fontWeight: '700',
  },
  actionBtn: {
    padding: 6,
  },
});
