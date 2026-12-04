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
import {
  REPORT_SLICE_COLORS,
  useReportFilterFromParams,
} from '@/components/khatabook/reportFilterParams';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency, formatShortDate } from '@/utils/format';
import {
  buildScopedReportData,
  isPositiveLedgerFlow,
} from '@/utils/ledgerAnalytics';

export default function SiteBillsReportPage() {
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

  const sortedEntries = useMemo(
    () =>
      [...scoped.siteEntries].sort(
        (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
      ),
    [scoped.siteEntries]
  );

  const filteredEntries = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedEntries;
    return sortedEntries.filter((entry) => {
      const sName = getSiteById(entry.siteId)?.name ?? '';
      const pName = entry.customerId ? getPartyById(entry.customerId)?.name ?? '' : '';
      const dateStr = formatShortDate(entry.date, language);
      return (
        sName.toLowerCase().includes(q) ||
        pName.toLowerCase().includes(q) ||
        (entry.note ?? '').toLowerCase().includes(q) ||
        dateStr.toLowerCase().includes(q)
      );
    });
  }, [sortedEntries, query, getSiteById, getPartyById, language]);

  const { pieSlices, bars } = useMemo(() => {
    const bySite = new Map<
      string,
      { id: string; name: string; getting: number; giving: number }
    >();
    for (const entry of scoped.siteEntries) {
      const sObj = getSiteById(entry.siteId);
      const pObj = entry.customerId ? getPartyById(entry.customerId) : undefined;
      const cur = bySite.get(entry.siteId) ?? {
        id: entry.siteId,
        name: sObj?.name ?? t('sitesTitle'),
        getting: 0,
        giving: 0,
      };
      if (
        isPositiveLedgerFlow(entry.type === 'got' ? 'got' : 'gave', pObj?.type)
      ) {
        cur.getting += entry.amount;
      } else {
        cur.giving += entry.amount;
      }
      bySite.set(entry.siteId, cur);
    }
    const list = Array.from(bySite.values()).sort(
      (a, b) => b.getting + b.giving - (a.getting + a.giving)
    );
    const slices: PieSlice[] = list.slice(0, 6).map((s, idx) => ({
      key: s.id,
      label: s.name,
      value: s.getting + s.giving,
      color: REPORT_SLICE_COLORS[idx % REPORT_SLICE_COLORS.length],
    }));
    const barItems: BorderlessBarItem[] = list.slice(0, 10).map((s) => ({
      key: s.id,
      label: s.name.split(' ')[0],
      primaryValue: s.getting,
      primaryColor: theme.get,
      secondaryValue: s.giving,
      secondaryColor: theme.give,
    }));
    return { pieSlices: slices, bars: barItems };
  }, [scoped.siteEntries, getSiteById, getPartyById, t, theme]);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('siteBillsBreakdown', { count: scoped.siteEntries.length })}
        subtitle={`${scoped.scopeLabel} • ${t('recordsCount', { count: filteredEntries.length })}`}
        showBack
        fallbackHref="/(tabs)/reports"
      />

      <FlatList
        data={filteredEntries}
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
              centerTitle={t('sitesTitle')}
              bars={bars}
              legendPrimary={t('gettingCol')}
              legendSecondary={t('givingCol')}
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
          const siteObj = getSiteById(item.siteId);
          const partyObj = item.customerId
            ? getPartyById(item.customerId)
            : undefined;
          const isGot = item.type === 'got';
          const isSupp = partyObj?.type === 'supplier';
          const color = isSupp
            ? isGot
              ? theme.give
              : theme.get
            : isGot
              ? theme.get
              : theme.give;
          const prefix = isSupp
            ? isGot
              ? `${t('purchaseLabel')} `
              : `${t('paymentLabel')} `
            : isGot
              ? t('gotPrefix')
              : t('gavePrefix');

          return (
            <Pressable
              onPress={() =>
                router.push({ pathname: '/site/[id]', params: { id: item.siteId } })
              }
              style={[
                styles.rowCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={styles.rowLeft}>
                <Text numberOfLines={1} style={[styles.rowTitle, { color: theme.text }]}>
                  {siteObj?.name ?? t('sitesTitle')}
                  {partyObj ? ` • ${partyObj.name}` : ''}
                </Text>
                <Text
                  numberOfLines={2}
                  style={[styles.rowSub, { color: theme.textSecondary }]}>
                  {formatShortDate(item.date, language)}
                  {item.note ? ` • ${item.note}` : ''}
                </Text>
              </View>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.rowAmount, { color }]}>
                {prefix}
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
              {t('noBillsRecordedYet')}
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
