import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { Party } from '@/types/khatabook';
import { formatCurrency, formatRelativeTime, getInitials } from '@/utils/format';

interface PartyCardProps {
  party: Party;
  balance: number;
  onPress: () => void;
}

export function PartyCard({ party, balance, onPress }: PartyCardProps) {
  const theme = useTheme();
  const isSupplier = party.type === 'supplier';

  const statusText = isSupplier
    ? balance > 0
      ? 'Total Paid'
      : balance < 0
        ? "You'll Give"
        : 'No Payments'
    : balance > 0
      ? "You'll Get"
      : balance < 0
        ? "You'll Give"
        : 'Settled';

  const amountColor = isSupplier
    ? balance > 0
      ? theme.primary
      : balance < 0
        ? theme.give
        : theme.textSecondary
    : balance > 0
      ? theme.get
      : balance < 0
        ? theme.give
        : theme.textSecondary;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
          opacity: pressed ? 0.85 : 1,
        },
      ]}>
      <View style={[styles.avatar, { backgroundColor: theme.primaryLight }]}>
        <Text style={[styles.avatarText, { color: theme.primary }]}>
          {getInitials(party.name)}
        </Text>
      </View>

      <View style={styles.info}>
        <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
          {party.name}
        </Text>
        <View style={styles.metaRow}>
          <View
            style={[
              styles.badge,
              { backgroundColor: theme.backgroundElement },
            ]}>
            <Text style={[styles.badgeText, { color: theme.textSecondary }]}>
              {isSupplier ? 'Supplier' : 'Customer'}
            </Text>
          </View>
          <Text style={[styles.updatedText, { color: theme.textSecondary }]}>
            {formatRelativeTime(party.updatedAt)}
          </Text>
        </View>
      </View>

      <View style={styles.amountCol}>
        <Text style={[styles.amount, { color: amountColor }]}>
          {formatCurrency(balance)}
        </Text>
        <Text style={[styles.statusText, { color: amountColor }]}>
          {statusText}
        </Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: Spacing.three,
    borderRadius: Radius.md,
    borderWidth: 1,
    gap: Spacing.two + 4,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 15,
    fontWeight: '700',
  },
  info: {
    flex: 1,
    gap: 4,
  },
  name: {
    fontSize: 16,
    fontWeight: '600',
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  updatedText: {
    fontSize: 12,
  },
  amountCol: {
    alignItems: 'flex-end',
    gap: 2,
  },
  amount: {
    fontSize: 16,
    fontWeight: '700',
  },
  statusText: {
    fontSize: 11,
    fontWeight: '600',
  },
});
