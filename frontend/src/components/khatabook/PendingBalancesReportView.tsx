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
import { formatCurrency } from '@/utils/format';
import { buildScopedReportData } from '@/utils/ledgerAnalytics';

interface PendingBalancesReportViewProps {
  mode: 'collections' | 'payments';
}

/** Shared report detail screen for Pending Collections and Pending Payments. */
export function PendingBalancesReportView({
  mode,
}: PendingBalancesReportViewProps) {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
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

  const isCollections = mode === 'collections';
  const rows = isCollections ? scoped.pendingReceivables : scoped.pendingPayables;
  const accentColor = isCollections ? theme.get : theme.give;

  const filteredRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return rows;
    return rows.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.type.toLowerCase().includes(q)
    );
  }, [rows, query]);

  const pieSlices: PieSlice[] = useMemo(() => {
    const top = rows.slice(0, 5);
    const rest = rows.slice(5);
    const slices: PieSlice[] = top.map((p, idx) => ({
      key: p.id,
      label: p.name,
      value: p.balance,
      color: REPORT_SLICE_COLORS[idx % REPORT_SLICE_COLORS.length],
    }));
    if (rest.length > 0) {
      slices.push({
        key: '__others__',
        label: `${t('all')} (${rest.length})`,
        value: rest.reduce((sum, r) => sum + r.balance, 0),
        color: '#64748B',
      });
    }
    return slices;
  }, [rows, t]);

  const bars: BorderlessBarItem[] = useMemo(
    () =>
      rows.slice(0, 12).map((p) => ({
        key: p.id,
        label: p.name.split(' ')[0],
        primaryValue: p.balance,
        primaryColor: accentColor,
      })),
    [rows, accentColor]
  );

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t(isCollections ? 'pendingCollections' : 'pendingPayments', {
          count: rows.length,
        })}
        subtitle={`${scoped.scopeLabel} • ${t('recordsCount', { count: filteredRows.length })}`}
        showBack
        fallbackHref="/(tabs)/reports"
      />

      <FlatList
        data={filteredRows}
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
              centerTitle={t(isCollections ? 'customerReceivable' : 'totalPayable')}
              bars={bars}
              legendPrimary={t(isCollections ? 'youWillGet' : 'youWillGive')}
              primaryColor={accentColor}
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
        renderItem={({ item }) => (
          <Pressable
            onPress={() =>
              router.push({ pathname: '/party/[id]', params: { id: item.id } })
            }
            style={[
              styles.rowCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.rowLeft}>
              <Text numberOfLines={1} style={[styles.rowTitle, { color: theme.text }]}>
                {item.name}
              </Text>
              <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                {isCollections
                  ? `+91 ${item.phone}`
                  : `${item.type === 'supplier' ? t('supplierLabel') : t('customerLabel')} • +91 ${item.phone}`}
              </Text>
            </View>
            <View style={styles.rowRight}>
              <Text
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.75}
                style={[styles.rowAmount, { color: accentColor }]}>
                {formatCurrency(item.balance)}
              </Text>
              <AppIcon name="chevronRight" size={16} color={theme.textSecondary} />
            </View>
          </Pressable>
        )}
        ListEmptyComponent={
          <View
            style={[
              styles.emptyCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {t(isCollections ? 'allBalancesSettled' : 'allPaymentsSettled')}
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
  rowRight: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowAmount: {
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
