import { Redirect, useLocalSearchParams } from 'expo-router';
import React, { useMemo, useState } from 'react';
import { FlatList, StyleSheet, Text, TextInput, View } from 'react-native';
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
import { formatCurrency, formatShortDate } from '@/utils/format';
import { buildScopedReportData } from '@/utils/ledgerAnalytics';

export default function DateSummaryReportPage() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const { isAuthenticated, user } = useAuth();
  const { parties, transactions, sites, siteEntries } = useLedger();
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

  const isSupplierScope =
    reportFilter.scope === 'all_suppliers' || reportFilter.scope === 'supplier';

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return scoped.dateWiseSummary;
    return scoped.dateWiseSummary.filter(
      (d) =>
        d.dateKey.toLowerCase().includes(q) ||
        formatShortDate(d.dateIso, language).toLowerCase().includes(q)
    );
  }, [scoped.dateWiseSummary, query, language]);

  const pieSlices: PieSlice[] = useMemo(
    () => [
      {
        key: 'getting',
        label: isSupplierScope ? t('paymentLabel') : t('gettingCol'),
        value: scoped.totalGetting,
        color: theme.get,
      },
      {
        key: 'giving',
        label: isSupplierScope ? t('purchaseLabel') : t('givingCol'),
        value: scoped.totalGiving,
        color: theme.give,
      },
    ],
    [isSupplierScope, scoped.totalGetting, scoped.totalGiving, t, theme]
  );

  const bars: BorderlessBarItem[] = useMemo(
    () =>
      scoped.dateWiseSummary
        .slice(0, 14)
        .reverse()
        .map((day) => ({
          key: day.dateKey,
          label: formatShortDate(day.dateIso, language).split(',')[0],
          primaryValue: day.getting,
          primaryColor: theme.get,
          secondaryValue: day.giving,
          secondaryColor: theme.give,
        })),
    [scoped.dateWiseSummary, language, theme]
  );

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('dateWiseSummaryTitle')}
        subtitle={`${scoped.scopeLabel} • ${t('recordsCount', { count: filteredRows.length })}`}
        showBack
        fallbackHref="/(tabs)/reports"
      />

      <FlatList
        data={filteredRows}
        keyExtractor={(item) => item.dateKey}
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
              centerTitle={t('totalNetSumLabel')}
              bars={bars}
              legendPrimary={isSupplierScope ? t('paymentLabel') : t('gettingCol')}
              legendSecondary={
                isSupplierScope ? t('purchaseLabel') : t('givingCol')
              }
              primaryColor={theme.get}
              secondaryColor={theme.give}
            />

            <View
              style={[
                styles.totalsCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={styles.totalsCell}>
                <Text style={[styles.totalsLabel, { color: theme.textSecondary }]}>
                  {isSupplierScope ? t('paymentLabel') : t('gettingCol')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                  style={[styles.totalsVal, { color: theme.get }]}>
                  {formatCurrency(scoped.totalGetting)}
                </Text>
              </View>
              <View style={[styles.vDiv, { backgroundColor: theme.border }]} />
              <View style={styles.totalsCell}>
                <Text style={[styles.totalsLabel, { color: theme.textSecondary }]}>
                  {isSupplierScope ? t('purchaseLabel') : t('givingCol')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                  style={[styles.totalsVal, { color: theme.give }]}>
                  {formatCurrency(scoped.totalGiving)}
                </Text>
              </View>
              <View style={[styles.vDiv, { backgroundColor: theme.border }]} />
              <View style={styles.totalsCell}>
                <Text style={[styles.totalsLabel, { color: theme.textSecondary }]}>
                  {t('totalNetSumLabel')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.72}
                  style={[
                    styles.totalsVal,
                    { color: scoped.totalNetSum >= 0 ? theme.get : theme.give },
                  ]}>
                  {scoped.totalNetSum >= 0 ? '+' : '-'}
                  {formatCurrency(scoped.totalNetSum)}
                </Text>
              </View>
            </View>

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

            <View
              style={[
                styles.tableHeaderCard,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}>
              <Text
                style={[styles.thText, styles.colDate, { color: theme.textSecondary }]}>
                {t('dateLabel')}
              </Text>
              <Text style={[styles.thText, styles.colNum, { color: theme.get }]}>
                {isSupplierScope ? t('paymentLabel') : t('gettingCol')}
              </Text>
              <Text style={[styles.thText, styles.colNum, { color: theme.give }]}>
                {isSupplierScope ? t('purchaseLabel') : t('givingCol')}
              </Text>
              <Text style={[styles.thText, styles.colNum, { color: theme.text }]}>
                {t('netCol')}
              </Text>
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <View
            style={[
              styles.rowCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text
              numberOfLines={1}
              style={[styles.tdText, styles.colDate, { color: theme.text }]}>
              {formatShortDate(item.dateIso, language)}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[styles.tdNum, styles.colNum, { color: theme.get }]}>
              {formatCurrency(item.getting)}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[styles.tdNum, styles.colNum, { color: theme.give }]}>
              {formatCurrency(item.giving)}
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.7}
              style={[
                styles.tdNum,
                styles.colNum,
                { color: item.net >= 0 ? theme.get : theme.give },
              ]}>
              {item.net >= 0 ? '+' : '-'}
              {formatCurrency(item.net)}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {t('noDateEntriesYet')}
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
  totalsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
  },
  totalsCell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  vDiv: {
    width: 1,
    height: 34,
  },
  totalsLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  totalsVal: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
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
  tableHeaderCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.two + 4,
    paddingVertical: 10,
  },
  thText: {
    fontSize: 11,
    fontWeight: '700',
  },
  rowCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.two + 4,
    paddingVertical: 11,
  },
  tdText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tdNum: {
    fontSize: 12,
    fontWeight: '700',
  },
  colDate: {
    flex: 1.25,
    minWidth: 0,
  },
  colNum: {
    flex: 1,
    minWidth: 0,
    textAlign: 'right',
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
