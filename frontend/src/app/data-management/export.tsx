import { Redirect } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import { exportEntityCsv, exportReportFile } from '@/services/exportService';
import { CsvEntityType, ExportPeriod } from '@/types/khatabook';
import { type PdfReportScope } from '@/utils/pdfReport';

const CSV_OPTIONS: {
  key: CsvEntityType | 'complete';
  title: string;
  subtitle: string;
}[] = [
  {
    key: 'customers',
    title: 'Customers & Suppliers CSV',
    subtitle: 'Export party names, phones, types & balances',
  },
  {
    key: 'transactions',
    title: 'Transactions CSV',
    subtitle: 'Export all credit/payment entries with party links & methods',
  },
  {
    key: 'payments',
    title: 'Payments / Cashbook CSV',
    subtitle: 'Export all Cash In & Cash Out entries',
  },
  {
    key: 'complete',
    title: 'Complete Account Data CSV',
    subtitle: 'Export summary, customers, transactions & payments',
  },
];

const PERIODS: { key: Exclude<ExportPeriod, 'all'>; label: string }[] = [
  { key: 'today', label: 'Today' },
  { key: 'weekly', label: 'Weekly' },
  { key: 'monthly', label: 'Monthly' },
  { key: 'yearly', label: 'Yearly' },
];

const REPORT_SCOPES: { key: PdfReportScope; label: string }[] = [
  { key: 'parties', label: 'Parties Only' },
  { key: 'cashbook', label: 'Cashbook Only' },
  { key: 'all', label: 'Both (Separate)' },
];

export default function ExportDataScreen() {
  const theme = useTheme();
  const { user, isAuthenticated } = useAuth();
  const { parties, transactions, cashbookEntries } = useLedger();

  const [selectedPeriod, setSelectedPeriod] =
    useState<Exclude<ExportPeriod, 'all'>>('monthly');
  const [selectedScope, setSelectedScope] = useState<PdfReportScope>('all');
  const [busyKey, setBusyKey] = useState<string | null>(null);
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const countFor = (key: CsvEntityType | 'complete') => {
    if (key === 'customers') return `${parties.length} records`;
    if (key === 'transactions') return `${transactions.length} records`;
    if (key === 'payments') return `${cashbookEntries.length} records`;
    return `${parties.length + transactions.length + cashbookEntries.length} total records`;
  };

  const handleExportCsv = async (key: CsvEntityType | 'complete') => {
    setBusyKey(key);
    setStatus(null);
    try {
      const { filename } = await exportEntityCsv(user, key);
      setStatus({
        type: 'success',
        text: `Shared / downloaded ${filename}`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Export failed.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  const handleExportReport = async (format: 'pdf' | 'csv') => {
    setBusyKey(`report-${format}`);
    setStatus(null);
    try {
      const { filename } = await exportReportFile(
        user,
        format,
        selectedPeriod,
        selectedScope
      );
      setStatus({
        type: 'success',
        text: `Shared / downloaded ${filename}`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Report export failed.',
      });
    } finally {
      setBusyKey(null);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Export Reports"
        subtitle="Share real CSV or PDF files via WhatsApp, Gmail & more"
        showBack
        fallbackHref="/(tabs)/profile"
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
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
              Share Data CSV Files
            </Text>
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {CSV_OPTIONS.map((opt, idx) => {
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
                        {isBusy ? '...' : 'Share CSV'}
                      </Text>
                    </View>
                  </Pressable>
                );
              })}
            </View>
          </View>

          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Period Business Report (PDF / CSV)
            </Text>
            <View
              style={[
                styles.periodCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={styles.periodRow}>
                {REPORT_SCOPES.map((s) => {
                  const active = selectedScope === s.key;
                  return (
                    <Pressable
                      key={s.key}
                      onPress={() => setSelectedScope(s.key)}
                      style={[
                        styles.periodChip,
                        {
                          backgroundColor: active
                            ? theme.primaryLight
                            : theme.backgroundElement,
                          borderWidth: 1,
                          borderColor: active ? theme.primary : 'transparent',
                        },
                      ]}>
                      <Text
                        style={[
                          styles.periodChipText,
                          {
                            color: active
                              ? theme.primary
                              : theme.textSecondary,
                          },
                        ]}>
                        {s.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              <View style={styles.periodRow}>
                {PERIODS.map((p) => {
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
                    {busyKey === 'report-pdf' ? 'Generating...' : 'Export PDF'}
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
                    {busyKey === 'report-csv' ? 'Generating...' : 'Export CSV'}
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
  rowLeft: { flex: 1, gap: 2 },
  rowTitle: { fontSize: 15, fontWeight: '600' },
  rowSub: { fontSize: 12 },
  sharePill: {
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
  exportBtns: { flexDirection: 'row', gap: 10 },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 12,
  },
  exportBtnText: { fontSize: 14, fontWeight: '700' },
});
