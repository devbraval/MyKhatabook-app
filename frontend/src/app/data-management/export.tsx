import { Redirect } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReportFilterBar } from '@/components/khatabook/ReportFilterBar';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import { exportEntityCsv, exportReportFile } from '@/services/exportService';
import { CsvEntityType, ExportPeriod, ReportFilterSpec } from '@/types/khatabook';

export default function ExportDataScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { parties, customers, suppliers, sites, siteEntries, transactions } =
    useLedger();

  const [reportFilter, setReportFilter] = useState<ReportFilterSpec>({
    scope: 'all_customers',
  });

  const csvOptions: {
    key: CsvEntityType | 'complete';
    title: string;
    subtitle: string;
  }[] = [
    {
      key: 'customers',
      title: t('csvOptCustomersTitle'),
      subtitle: t('csvOptCustomersSub'),
    },
    {
      key: 'transactions',
      title: t('csvOptTransactionsTitle'),
      subtitle: t('csvOptTransactionsSub'),
    },
    {
      key: 'complete',
      title: t('csvOptCompleteTitle'),
      subtitle: t('csvOptCompleteSub'),
    },
  ];

  const periods: { key: ExportPeriod; label: string }[] = [
    { key: 'today', label: t('periodToday') },
    { key: 'weekly', label: t('periodWeekly') },
    { key: 'monthly', label: t('periodMonthly') },
    { key: 'yearly', label: t('periodYearly') },
    { key: 'all', label: t('periodAllTime') },
  ];

  const [selectedPeriod, setSelectedPeriod] = useState<ExportPeriod>('monthly');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const countFor = (key: CsvEntityType | 'complete') => {
    if (key === 'customers') return t('recordsCount', { count: parties.length });
    if (key === 'transactions') {
      return t('recordsCount', { count: transactions.length });
    }
    return t('totalRecordsCount', {
      count:
        parties.length +
        transactions.length +
        sites.length +
        siteEntries.length,
    });
  };

  const handleExportCsv = async (key: CsvEntityType | 'complete') => {
    setBusyKey(key);
    setStatus(null);
    try {
      const { filename } = await exportEntityCsv(user, key);
      setStatus({
        type: 'success',
        text: t('sharedDownloadedMsg', { filename }),
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : t('errExportFailed'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleExportReport = async (format: 'pdf' | 'csv') => {
    setStatus(null);
    if (reportFilter.scope === 'customer' && !reportFilter.partyId) {
      setStatus({ type: 'error', text: t('selectCustomerForReport') });
      return;
    }
    if (reportFilter.scope === 'supplier' && !reportFilter.partyId) {
      setStatus({ type: 'error', text: t('selectSupplierForReport') });
      return;
    }
    if (reportFilter.scope === 'site' && !reportFilter.siteId) {
      setStatus({ type: 'error', text: t('selectSiteForReport') });
      return;
    }

    setBusyKey(`report-${format}`);
    try {
      const { filename } = await exportReportFile(
        user,
        format,
        selectedPeriod,
        reportFilter
      );
      setStatus({
        type: 'success',
        text: t('sharedDownloadedMsg', { filename }),
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : t('errReportExportFailed'),
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('exportReportsTitle')}
        subtitle={t('exportReportsSubtitle')}
        showBack
        fallbackHref="/(tabs)/profile"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.five) },
        ]}>
        <View style={styles.container}>
          {status ? (
            <View
              style={[
                styles.banner,
                {
                  backgroundColor:
                    status.type === 'success' ? theme.getLight : theme.giveLight,
                  borderColor:
                    status.type === 'success' ? theme.get : theme.give,
                },
              ]}>
              <Text
                style={[
                  styles.bannerText,
                  { color: status.type === 'success' ? theme.get : theme.give },
                ]}>
                {status.text}
              </Text>
            </View>
          ) : null}

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t('shareDataCsvFiles')}
            </Text>
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {csvOptions.map((opt, idx) => {
                const isBusy = busyKey === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => handleExportCsv(opt.key)}
                    disabled={busyKey !== null}
                    style={({ pressed }) => [
                      styles.row,
                      idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                      { opacity: isBusy ? 0.5 : pressed ? 0.75 : 1 },
                    ]}>
                    <View style={styles.rowLeft}>
                      <Text style={[styles.rowTitle, { color: theme.text }]}>
                        {opt.title}
                      </Text>
                      <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                        {opt.subtitle} • {countFor(opt.key)}
                      </Text>
                    </View>
                    <View
                      style={[
                        styles.sharePill,
                        { backgroundColor: theme.getLight },
                      ]}>
                      <AppIcon name="excel" size={16} color={theme.get} />
                      <Text style={[styles.shareText, { color: theme.get }]}>
                        {isBusy ? '...' : t('shareCsvBtn')}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t('periodBusinessReport')}
            </Text>
            <ReportFilterBar
              value={reportFilter}
              onChange={(next) => {
                setReportFilter(next);
                setStatus(null);
              }}
              customers={customers}
              suppliers={suppliers}
              sites={sites}
            />
            <View
              style={[
                styles.periodCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={styles.periodRow}>
                {periods.map((p) => {
                  const active = selectedPeriod === p.key;
                  return (
                    <Pressable
                      key={p.key}
                      onPress={() => setSelectedPeriod(p.key)}
                      style={[
                        styles.periodChip,
                        {
                          backgroundColor: active
                            ? theme.primary
                            : theme.backgroundElement,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.periodChipText,
                          {
                            color: active
                              ? theme.primaryText
                              : theme.textSecondary,
                          },
                        ]}>
                        {p.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.exportBtns}>
                <Pressable
                  onPress={() => handleExportReport('pdf')}
                  disabled={busyKey !== null}
                  style={({ pressed }) => [
                    styles.exportBtn,
                    {
                      backgroundColor: theme.giveLight,
                      borderColor: theme.give,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}>
                  <AppIcon name="pdf" size={18} color={theme.give} />
                  <Text style={[styles.exportBtnText, { color: theme.give }]}>
                    {busyKey === 'report-pdf' ? t('generating') : t('exportPdfBtn')}
                  </Text>
                </Pressable>

                <Pressable
                  onPress={() => handleExportReport('csv')}
                  disabled={busyKey !== null}
                  style={({ pressed }) => [
                    styles.exportBtn,
                    {
                      backgroundColor: theme.getLight,
                      borderColor: theme.get,
                      opacity: pressed ? 0.8 : 1,
                    },
                  ]}>
                  <AppIcon name="excel" size={18} color={theme.get} />
                  <Text style={[styles.exportBtnText, { color: theme.get }]}>
                    {busyKey === 'report-csv' ? t('generating') : t('exportCsvBtn')}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: Spacing.three, paddingBottom: Spacing.five },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  banner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bannerText: { fontSize: 13, fontWeight: '600' },
  section: { gap: 8 },
  sectionTitle: { fontSize: 16, fontWeight: '700' },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    gap: 10,
  },
  rowLeft: { flex: 1, minWidth: 0, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12 },
  sharePill: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  shareText: { fontSize: 12, fontWeight: '700' },
  periodCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  periodRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  periodChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  periodChipText: { fontSize: 13, fontWeight: '700' },
  exportBtns: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  exportBtn: {
    flex: 1,
    minWidth: 130,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  exportBtnText: { flexShrink: 1, fontSize: 14, fontWeight: '700' },
});
