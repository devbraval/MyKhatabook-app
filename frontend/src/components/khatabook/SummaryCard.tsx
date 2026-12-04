import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

interface SummaryCardProps {
  leftLabel: string;
  leftAmount: number;
  leftTone?: 'get' | 'give';
  rightLabel: string;
  rightAmount: number;
  rightTone?: 'get' | 'give';
}

export function SummaryCard({
  leftLabel,
  leftAmount,
  leftTone = 'get',
  rightLabel,
  rightAmount,
  rightTone = 'give',
}: SummaryCardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: theme.surface,
          borderColor: theme.border,
        },
      ]}>
      <View style={styles.column}>
        <Text
          style={[styles.label, { color: theme.textSecondary }]}
          numberOfLines={2}>
          {leftLabel}
        </Text>
        <Text
          style={[
            styles.amount,
            { color: leftTone === 'get' ? theme.get : theme.give },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}>
          {formatCurrency(leftAmount)}
        </Text>
      </View>

      <View style={[styles.divider, { backgroundColor: theme.border }]} />

      <View style={styles.column}>
        <Text
          style={[styles.label, { color: theme.textSecondary }]}
          numberOfLines={2}>
          {rightLabel}
        </Text>
        <Text
          style={[
            styles.amount,
            { color: rightTone === 'get' ? theme.get : theme.give },
          ]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}>
          {formatCurrency(rightAmount)}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
  },
  column: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: 6,
    gap: 4,
  },
  divider: {
    width: 1,
    height: 36,
  },
  label: {
    fontSize: 12.5,
    fontWeight: '500',
    textAlign: 'center',
  },
  amount: {
    fontSize: 20,
    fontWeight: '700',
    textAlign: 'center',
  },
});
