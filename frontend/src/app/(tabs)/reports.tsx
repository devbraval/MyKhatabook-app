import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ReportCharts } from '@/components/khatabook/ReportCharts';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { SummaryCard } from '@/components/khatabook/SummaryCard';
import { AppIcon } from '@/components/ui/AppIcon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import { exportReportFile } from '@/services/exportService';
import { ExportPeriod } from '@/types/khatabook';
import {
  formatCurrency,
  formatPaymentMethod,
  formatShortDate,
} from '@/utils/format';

type ExportFormat = 'pdf' | 'csv';
type ReportTab = 'parties' | 'cashbook';

const EXPORT_PERIOD_OPTIONS: {
  key: Exclude<ExportPeriod, 'all'>;
  label: string;
  description: string;
}[] = [
  { key: 'today', label: 'Today', description: "Today's transactions & cashbook" },
  { key: 'weekly', label: 'Weekly', description: 'Last 7 days report' },
  { key: 'monthly', label: 'Monthly', description: 'Current month report' },
  { key: 'yearly', label: 'Yearly', description: 'Current year report' },
];

export default function ReportsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const {
    transactions,
    cashbookEntries,
    totals,
    cashbookTotals,
    partyPaymentMethodBreakdown,
    cashbookPaymentMethodBreakdown,
    partyMonthlyBreakdown,
    cashbookMonthlyBreakdown,
    frequentParties,
    pendingReceivables,
    isLoading,
    refreshLedger,
    getPartyById,
  } = useLedger();

  const [activeTab, setActiveTab] = useState<ReportTab>('parties');
  const [pendingFormat, setPendingFormat] = useState<ExportFormat | null>(null);
  const [exportingFormat, setExportingFormat] = useState<ExportFormat | null>(
    null
  );
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  const handleExport = async (
    format: ExportFormat,
    period: Exclude<ExportPeriod, 'all'>
  ) => {
    if (!user) return;
    setPendingFormat(null);
    setExportingFormat(format);
    setStatusMessage(null);

    try {
      const { filename } = await exportReportFile(
        user,
        format,
        period,
        activeTab
      );
      const periodLabel =
        EXPORT_PERIOD_OPTIONS.find((p) => p.key === period)?.label ?? period;

      setStatusMessage({
        type: 'success',
        text: `${activeTab === 'parties' ? 'Parties' : 'Cashbook'} ${periodLabel} ${
          format === 'pdf' ? 'PDF' : 'CSV / Excel'
        } ready (${filename}).`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : `Unable to export ${format.toUpperCase()} report.`,
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const recentTransactions = [...transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  const recentCashbookEntries = [...cashbookEntries]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  const isPartiesTab = activeTab === 'parties';

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Reports & Summary"
        subtitle={
          isPartiesTab
            ? `${transactions.length} party transactions • Offline`
            : `${cashbookEntries.length} cashbook entries • Offline`
        }
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isLoading}
            onRefresh={refreshLedger}
            tintColor={theme.primary}
          />
        }>
        <View style={styles.container}>
          <View
            style={[
              styles.tabBar,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            {(
              [
                { key: 'parties', label: 'Parties Report' },
                { key: 'cashbook', label: 'Cashbook Report' },
              ] as const
            ).map((tab) => {
              const active = activeTab === tab.key;
              return (
                <Pressable
                  key={tab.key}
                  onPress={() => setActiveTab(tab.key)}
                  style={[
                    styles.tabBtn,
                    active && { backgroundColor: theme.primary },
                  ]}>
                  <Text
                    style={[
                      styles.tabBtnText,
                      {
                        color: active ? theme.primaryText : theme.textSecondary,
                      },
                    ]}>
                    {tab.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          {isPartiesTab ? (
            <SummaryCard
              leftLabel="Customer Receivable"
              leftAmount={totals.youWillGet}
              leftTone="get"
              rightLabel="Total Payable"
              rightAmount={totals.youWillGive}
              rightTone="give"
            />
          ) : (
            <SummaryCard
              leftLabel="Total Cash In"
              leftAmount={cashbookTotals.totalIn}
              leftTone="get"
              rightLabel="Total Cash Out"
              rightAmount={cashbookTotals.totalOut}
              rightTone="give"
            />
          )}

          <View
            style={[
              styles.exportCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.exportTopRow}>
              <View
                style={[
                  styles.exportIconBadge,
                  { backgroundColor: theme.primaryLight },
                ]}>
                <AppIcon name="excel" size={20} color={theme.primary} />
              </View>
              <View style={styles.exportHeader}>
                <Text style={[styles.exportTitle, { color: theme.text }]}>
                  {isPartiesTab
                    ? 'Export & Share Parties Report'
                    : 'Export & Share Cashbook Report'}
                </Text>
                <Text style={[styles.exportSub, { color: theme.textSecondary }]}>
                  Choose Today, Weekly, Monthly, or Yearly via WhatsApp or PDF
                </Text>
              </View>
            </View>
            <View style={styles.exportBtns}>
              <Pressable
                onPress={() => setPendingFormat('pdf')}
                disabled={exportingFormat !== null}
                style={({ pressed }) => [
                  styles.exportBtn,
                  {
                    backgroundColor: theme.giveLight,
                    borderColor: theme.give,
                    opacity: exportingFormat === 'pdf' ? 0.6 : pressed ? 0.85 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}>
                <View style={[styles.exportBtnIconWrap, { backgroundColor: theme.surface }]}>
                  <AppIcon name="pdf" size={16} color={theme.give} />
                </View>
                <View style={styles.exportBtnMeta}>
                  <Text style={[styles.exportBtnText, { color: theme.give }]}>
                    {exportingFormat === 'pdf' ? 'Creating...' : 'PDF Report'}
                  </Text>
                  <Text style={[styles.exportBtnHint, { color: theme.textSecondary }]}>
                    Styled statement
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => setPendingFormat('csv')}
                disabled={exportingFormat !== null}
                style={({ pressed }) => [
                  styles.exportBtn,
                  {
                    backgroundColor: theme.getLight,
                    borderColor: theme.get,
                    opacity: exportingFormat === 'csv' ? 0.6 : pressed ? 0.85 : 1,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  },
                ]}>
                <View style={[styles.exportBtnIconWrap, { backgroundColor: theme.surface }]}>
                  <AppIcon name="excel" size={16} color={theme.get} />
                </View>
                <View style={styles.exportBtnMeta}>
                  <Text style={[styles.exportBtnText, { color: theme.get }]}>
                    {exportingFormat === 'csv' ? 'Creating...' : 'CSV / Excel'}
                  </Text>
                  <Text style={[styles.exportBtnHint, { color: theme.textSecondary }]}>
                    Shareable sheet
                  </Text>
                </View>
              </Pressable>
            </View>
          </View>

          {statusMessage ? (
            <View
              style={[
                styles.statusBanner,
                {
                  backgroundColor:
                    statusMessage.type === 'success'
                      ? theme.getLight
                      : theme.giveLight,
                  borderColor:
                    statusMessage.type === 'success' ? theme.get : theme.give,
                },
              ]}>
              <Text
                style={[
                  styles.statusBannerText,
                  {
                    color:
                      statusMessage.type === 'success' ? theme.get : theme.give,
                  },
                ]}>
                {statusMessage.text}
              </Text>
            </View>
          ) : null}

          {isPartiesTab ? (
            <>
              <View
                style={[
                  styles.netBanner,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <View>
                  <Text style={[styles.netLabel, { color: theme.textSecondary }]}>
                    Total Paid to Suppliers
                  </Text>
                  <Text style={[styles.netAmount, { color: theme.primary }]}>
                    {formatCurrency(totals.totalPaidToSuppliers)}
                  </Text>
                </View>
                <View
                  style={[styles.netPill, { backgroundColor: theme.primaryLight }]}>
                  <Text style={[styles.netPillText, { color: theme.primary }]}>
                    Supplier Payments
                  </Text>
                </View>
              </View>

              <ReportCharts
                mode="parties"
                monthlyBreakdown={partyMonthlyBreakdown}
                receivedBreakdown={partyPaymentMethodBreakdown.received}
                paidBreakdown={partyPaymentMethodBreakdown.paid}
                creditGivenBreakdown={partyPaymentMethodBreakdown.creditGiven}
                frequentParties={frequentParties}
              />

              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Pending Collections ({pendingReceivables.length})
                </Text>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  {pendingReceivables.length === 0 ? (
                    <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                      All customer balances are settled.
                    </Text>
                  ) : (
                    pendingReceivables.map((party, idx) => (
                      <Pressable
                        key={party.id}
                        onPress={() =>
                          router.push({ pathname: '/party/[id]', params: { id: party.id } })
                        }
                        style={[
                          styles.row,
                          idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                        ]}>
                        <View style={styles.rowLeft}>
                          <Text style={[styles.rowTitle, { color: theme.text }]}>
                            {party.name}
                          </Text>
                          <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                            +91 {party.phone}
                          </Text>
                        </View>
                        <View style={styles.rowRight}>
                          <Text style={[styles.rowAmount, { color: theme.get }]}>
                            {formatCurrency(party.balance)}
                          </Text>
                          <AppIcon name="chevronRight" size={16} color={theme.textSecondary} />
                        </View>
                      </Pressable>
                    ))
                  )}
                </View>
              </View>

              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Recent Party Entries
                </Text>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  {recentTransactions.length === 0 ? (
                    <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                      No party transactions recorded yet.
                    </Text>
                  ) : (
                    recentTransactions.map((tx, idx) => {
                      const party = getPartyById(tx.partyId);
                      const isGave = tx.type === 'gave';
                      const isSupplier = party?.type === 'supplier';
                      const label = isSupplier
                        ? 'Paid '
                        : isGave
                          ? 'Gave '
                          : 'Got ';
                      const amountColor = isSupplier
                        ? theme.primary
                        : isGave
                          ? theme.give
                          : theme.get;

                      return (
                        <View
                          key={tx.id}
                          style={[
                            styles.row,
                            idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                          ]}>
                          <View style={styles.rowLeft}>
                            <Text style={[styles.rowTitle, { color: theme.text }]}>
                              {party?.name ?? 'Party'}
                            </Text>
                            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                              {formatShortDate(tx.date)} •{' '}
                              {formatPaymentMethod(tx.paymentMethod)}
                              {tx.note ? ` • ${tx.note}` : ''}
                            </Text>
                          </View>
                          <Text style={[styles.rowAmount, { color: amountColor }]}>
                            {label}
                            {formatCurrency(tx.amount)}
                          </Text>
                        </View>
                      );
                    })
                  )}
                </View>
              </View>
            </>
          ) : (
            <>
              <View
                style={[
                  styles.netBanner,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <View>
                  <Text style={[styles.netLabel, { color: theme.textSecondary }]}>
                    Net Cash in Hand
                  </Text>
                  <Text
                    style={[
                      styles.netAmount,
                      {
                        color:
                          cashbookTotals.netCash >= 0 ? theme.get : theme.give,
                      },
                    ]}>
                    {formatCurrency(cashbookTotals.netCash)}
                  </Text>
                </View>
                <View
                  style={[styles.netPill, { backgroundColor: theme.primaryLight }]}>
                  <Text style={[styles.netPillText, { color: theme.primary }]}>
                    Cashbook Balance
                  </Text>
                </View>
              </View>

              <ReportCharts
                mode="cashbook"
                monthlyBreakdown={cashbookMonthlyBreakdown}
                receivedBreakdown={cashbookPaymentMethodBreakdown.received}
                paidBreakdown={cashbookPaymentMethodBreakdown.paid}
              />

              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  Recent Cashbook Entries
                </Text>
                <View
                  style={[
                    styles.card,
                    { backgroundColor: theme.surface, borderColor: theme.border },
                  ]}>
                  {recentCashbookEntries.length === 0 ? (
                    <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                      No cashbook entries recorded yet.
                    </Text>
                  ) : (
                    recentCashbookEntries.map((entry, idx) => {
                      const isIn = entry.type === 'in';
                      return (
                        <View
                          key={entry.id}
                          style={[
                            styles.row,
                            idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                          ]}>
                          <View style={styles.rowLeft}>
                            <Text style={[styles.rowTitle, { color: theme.text }]}>
                              {entry.note || (isIn ? 'Cash In' : 'Cash Out')}
                            </Text>
                            <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                              {formatShortDate(entry.date)} •{' '}
                              {formatPaymentMethod(entry.paymentMode)}
                            </Text>
                          </View>
                          <Text
                            style={[
                              styles.rowAmount,
                              { color: isIn ? theme.get : theme.give },
                            ]}>
                            {isIn ? '+ ' : '- '}
                            {formatCurrency(entry.amount)}
                          </Text>
                        </View>
                      );
                    })
                  )}
                </View>
              </View>
            </>
          )}
        </View>
      </ScrollView>

      <Modal
        visible={pendingFormat !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setPendingFormat(null)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setPendingFormat(null)}>
          <Pressable
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={() => {}}>
            <Text style={[styles.modalTitle, { color: theme.text }]}>
              Export {pendingFormat === 'pdf' ? 'PDF' : 'CSV / Excel'} Report
            </Text>
            <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
              Select time range to generate and share your file
            </Text>

            <View style={styles.periodList}>
              {EXPORT_PERIOD_OPTIONS.map((option) => (
                <Pressable
                  key={option.key}
                  onPress={() => {
                    if (pendingFormat) {
                      handleExport(pendingFormat, option.key);
                    }
                  }}
                  style={({ pressed }) => [
                    styles.periodOption,
                    {
                      backgroundColor: theme.backgroundElement,
                      borderColor: theme.border,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <View style={styles.periodInfo}>
                    <Text style={[styles.periodTitle, { color: theme.text }]}>
                      {option.label}
                    </Text>
                    <Text
                      style={[styles.periodDesc, { color: theme.textSecondary }]}>
                      {option.description}
                    </Text>
                  </View>
                  <AppIcon
                    name="download"
                    size={18}
                    color={pendingFormat === 'pdf' ? theme.give : theme.get}
                  />
                </Pressable>
              ))}
            </View>

            <Pressable
              onPress={() => setPendingFormat(null)}
              style={({ pressed }) => [
                styles.cancelBtn,
                {
                  borderColor: theme.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}>
              <Text style={[styles.cancelText, { color: theme.textSecondary }]}>
                Cancel
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  tabBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: 4,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  exportCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.three,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  exportTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  exportIconBadge: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportHeader: {
    flex: 1,
    gap: 2,
  },
  exportTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  exportSub: {
    fontSize: 12,
    lineHeight: 17,
  },
  exportBtns: {
    flexDirection: 'row',
    gap: 10,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 11,
  },
  exportBtnIconWrap: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnMeta: {
    flex: 1,
    gap: 1,
  },
  exportBtnText: {
    fontSize: 14,
    fontWeight: '700',
  },
  exportBtnHint: {
    fontSize: 11,
  },
  statusBanner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  statusBannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  netBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  netLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  netAmount: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  netPill: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  netPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  section: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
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
    gap: Spacing.two,
  },
  rowLeft: {
    flex: 1,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  rowAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
  emptyText: {
    padding: Spacing.three,
    fontSize: 14,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + 4,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalSub: {
    fontSize: 13,
    marginTop: -6,
  },
  periodList: {
    gap: 8,
  },
  periodOption: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  periodInfo: {
    flex: 1,
    gap: 2,
  },
  periodTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  periodDesc: {
    fontSize: 12,
  },
  cancelBtn: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 11,
    alignItems: 'center',
    marginTop: 2,
  },
  cancelText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
