import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  BorderlessChartCard,
  type BorderlessBarItem,
} from '@/components/khatabook/BorderlessChartCard';
import { type PieSlice } from '@/components/khatabook/PieChart';
import { useReportFilterFromParams } from '@/components/khatabook/reportFilterParams';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import {
  formatCurrency,
  formatPaymentMethod,
  formatShortDate,
} from '@/utils/format';
import { buildScopedReportData } from '@/utils/ledgerAnalytics';

export default function RecentEntriesReportPage() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const { isAuthenticated, user } = useAuth();
  const {
    parties,
    transactions,
    sites,
    siteEntries,
    getPartyById,
    getSiteById,
  } = useLedger();
  const [query, setQuery] = useState('');

  const params = useLocalSearchParams<{
    scope?: string;
    partyId?: string;
    siteId?: string;
  }>();
  const reportFilter = useReportFilterFromParams(params);

  const scoped = useMemo(
    () =>
      buildScopedReportData({
        filter: reportFilter,
        parties,
        transactions,
        sites,
        siteEntries,
      }),
    [reportFilter, parties, transactions, sites, siteEntries]
  );

  const sortedTransactions = useMemo(
    () =>
      [...scoped.transactions].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [scoped.transactions]
  );

  const filteredTransactions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedTransactions;
    return sortedTransactions.filter((tx) => {
      const pName = getPartyById(tx.partyId)?.name ?? '';
      const sName = tx.siteId ? getSiteById(tx.siteId)?.name ?? '' : '';
      const methodStr = formatPaymentMethod(tx.paymentMethod, language);
      const dateStr = formatShortDate(tx.date, language);
      return (
        pName.toLowerCase().includes(q) ||
        sName.toLowerCase().includes(q) ||
        methodStr.toLowerCase().includes(q) ||
        (tx.note ?? '').toLowerCase().includes(q) ||
        dateStr.toLowerCase().includes(q)
      );
    });
  }, [sortedTransactions, query, getPartyById, getSiteById, language]);

  const pieSlices: PieSlice[] = useMemo(
    () => [
      {
        key: 'received',
        label: t('receivedLabel'),
        value: scoped.paymentMethodBreakdown.received.total,
        color: theme.get,
      },
      {
        key: 'paid',
        label: t('paidLabel'),
        value: scoped.paymentMethodBreakdown.paid.total,
        color: theme.primary,
      },
      {
        key: 'credit',
        label: t('creditGivenLabel'),
        value: scoped.paymentMethodBreakdown.creditGiven.total,
        color: theme.give,
      },
    ],
    [scoped.paymentMethodBreakdown, t, theme]
  );

  const bars: BorderlessBarItem[] = useMemo(
    () =>
      scoped.monthlyBreakdown.map((m) => ({
        key: m.month,
        label: m.label.split(' ')[0],
        primaryValue: m.received,
        primaryColor: theme.get,
        secondaryValue: m.paid + m.customerCredit,
        secondaryColor: theme.give,
      })),
    [scoped.monthlyBreakdown, theme]
  );

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('recentEntries')}
        subtitle={`${scoped.scopeLabel} • ${t('recordsCount', { count: filteredTransactions.length })}`}
        showBack
        fallbackHref="/(tabs)/reports"
      />

      <FlatList
        data={filteredTransactions}
        keyExtractor={(item) => item.id}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.four) },
        ]}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.headerWrap}>
            <BorderlessChartCard
              subtitle={scoped.scopeLabel}
              pieSlices={pieSlices}
              centerTitle={t('recentEntries')}
              bars={bars}
              legendPrimary={t('receivedLabel')}
              legendSecondary={`${t('paidLabel')} / ${t('creditShortLabel')}`}
              primaryColor={theme.get}
              secondaryColor={theme.give}
            />

            <View
              style={[
                styles.searchBox,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <AppIcon name="search" size={18} color={theme.textSecondary} />
              <TextInput
                placeholder={t('searchRecordsPlaceholder')}
                placeholderTextColor={theme.textSecondary}
                value={query}
                onChangeText={setQuery}
                disableFullscreenUI
                style={[styles.searchInput, { color: theme.text }]}
              />
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const partyObj = getPartyById(item.partyId);
          const siteObj = item.siteId ? getSiteById(item.siteId) : undefined;
          const isGave = item.type === 'gave';
          const isSupp = partyObj?.type === 'supplier';
          const label = isSupp
            ? isGave
              ? `${t('paymentLabel')} `
              : `${t('purchaseLabel')} `
            : isGave
              ? t('gavePrefix')
              : t('gotPrefix');
          const amountColor = isSupp
            ? isGave
              ? theme.get
              : theme.give
            : isGave
              ? theme.give
              : theme.get;

          return (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: '/party/[id]',
                  params: { id: item.partyId },
                })
              }
              style={[
                styles.rowCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={styles.rowLeft}>
                <Text numberOfLines={1} style={[styles.rowTitle, { color: theme.text }]}>
                  {partyObj?.name ?? t('customerOrSupplierFallback')}
                  {siteObj ? ` • ${siteObj.name}` : ''}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[styles.rowSub, { color: theme.textSecondary }]}>
                  {formatShortDate(item.date, language)} •{' '}
                  {formatPaymentMethod(item.paymentMethod, language)}
                  {item.note ? ` • ${item.note}` : ''}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.rowAmount, { color: amountColor }]}>
                {label}
                {formatCurrency(item.amount)}
              </Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {t('noTransactionsRecordedYet')}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  listContent: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: 10,
  },
  headerWrap: {
    gap: Spacing.two + 4,
    marginBottom: 4,
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 8,
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  rowLeft: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowSub: {
    fontSize: 12,
  },
  rowAmount: {
    flexShrink: 0,
    fontSize: 14,
    fontWeight: '700',
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.four,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});
