import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { Radius, Spacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';
import { openOrShareAttachment } from '@/services/fileSharing';
import { PartyType, Transaction } from '@/types/khatabook';
import {
  formatCurrency,
  formatPaymentMethod,
  formatShortDate,
} from '@/utils/format';

interface TransactionRowProps {
  transaction: Transaction;
  partyType?: PartyType;
  siteName?: string;
  onEdit?: (transaction: Transaction) => void;
  onDelete?: (id: string) => void;
}

export function TransactionRow({
  transaction,
  partyType = 'customer',
  siteName,
  onEdit,
  onDelete,
}: TransactionRowProps) {
  const theme = useTheme();
  const { language, t } = useLanguage();
  const isGave = transaction.type === 'gave';
  const isSupplier = partyType === 'supplier';

  const pillLabel = isSupplier
    ? isGave
      ? t('paymentLabel')
      : t('purchaseLabel')
    : isGave
      ? t('youGave')
      : t('youGot');

  const fallbackNote = isSupplier
    ? isGave
      ? t('paymentMadeToSupplier')
      : t('purchaseFromSupplierNote')
    : isGave
      ? t('creditGiven')
      : t('paymentReceived');

  const isNegativeImpact = isSupplier ? !isGave : isGave;
  const pillBg = isNegativeImpact ? theme.giveLight : theme.getLight;
  const pillColor = isNegativeImpact ? theme.give : theme.get;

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
            {formatShortDate(transaction.date, language)}
          </Text>
          <View
            style={[
              styles.methodChip,
              { backgroundColor: theme.backgroundElement },
            ]}>
            <Text style={[styles.methodText, { color: theme.textSecondary }]}>
              {formatPaymentMethod(transaction.paymentMethod, language)}
            </Text>
          </View>
        </View>
        <Text style={[styles.note, { color: theme.text }]} numberOfLines={2}>
          {transaction.note || fallbackNote}
        </Text>
        {(siteName || transaction.billUri) ? (
          <View style={styles.extraMetaRow}>
            {siteName ? (
              <View
                style={[
                  styles.extraBadge,
                  { backgroundColor: theme.primaryLight },
                ]}>
                <AppIcon name="site" size={11} color={theme.primary} />
                <Text
                  style={[styles.extraBadgeText, { color: theme.primary }]}
                  numberOfLines={1}>
                  {siteName}
                </Text>
              </View>
            ) : null}
            {transaction.billUri ? (
              <Pressable
                onPress={() => {
                  void openOrShareAttachment({
                    uri: transaction.billUri ?? '',
                    name: transaction.billName ?? '',
                    mimeType: transaction.billMime ?? '',
                  }).catch(() => {});
                }}
                style={[
                  styles.extraBadge,
                  { backgroundColor: theme.backgroundElement },
                ]}>
                <AppIcon name="attach" size={11} color={theme.primary} />
                <Text
                  style={[styles.extraBadgeText, { color: theme.primary }]}
                  numberOfLines={1}>
                  {transaction.billName || t('attachmentFallback')}
                </Text>
              </Pressable>
            ) : null}
          </View>
        ) : null}
      </View>

      <View style={styles.right}>
        <View style={[styles.pill, { backgroundColor: pillBg }]}>
          <Text style={[styles.pillLabel, { color: pillColor }]} numberOfLines={1}>
            {pillLabel}
          </Text>
          <Text
            style={[styles.amount, { color: pillColor }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.75}>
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
    padding: Spacing.two + 4,
    gap: Spacing.two,
  },
  left: {
    flex: 1,
    minWidth: 0,
    gap: 4,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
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
  extraMetaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  extraBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: Radius.sm,
    maxWidth: 180,
  },
  extraBadgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  note: {
    fontSize: 14,
    fontWeight: '500',
  },
  right: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 2,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.sm,
    alignItems: 'flex-end',
    maxWidth: 120,
  },
  pillLabel: {
    fontSize: 10.5,
    fontWeight: '600',
  },
  amount: {
    fontSize: 14.5,
    fontWeight: '700',
  },
  actionBtn: {
    padding: 5,
  },
});
