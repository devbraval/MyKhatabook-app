import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ReportFilterBar } from '@/components/khatabook/ReportFilterBar';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { SummaryCard } from '@/components/khatabook/SummaryCard';
import { AppIcon } from '@/components/ui/AppIcon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import { exportReportFile } from '@/services/exportService';
import { ExportPeriod, ReportFilterSpec } from '@/types/khatabook';
import {
  formatCurrency,
  formatPaymentMethod,
  formatShortDate,
  formatSignedCurrency,
} from '@/utils/format';
import { buildScopedReportData } from '@/utils/ledgerAnalytics';

type ExportFormat = 'pdf' | 'csv';

export default function ReportsScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { language, t } = useLanguage();

  const exportPeriodOptions: {
    key: ExportPeriod;
    label: string;
    description: string;
  }[] = [
    { key: 'today', label: t('periodToday'), description: t('periodTodayDesc') },
    { key: 'weekly', label: t('periodWeekly'), description: t('periodWeeklyDesc') },
    { key: 'monthly', label: t('periodMonthly'), description: t('periodMonthlyDesc') },
    { key: 'yearly', label: t('periodYearly'), description: t('periodYearlyDesc') },
    { key: 'all', label: t('periodAllTime'), description: t('periodAllTimeDesc') },
  ];

  const {
    parties,
    customers,
    suppliers,
    transactions,
    sites,
    siteEntries,
    isLoading,
    refreshLedger,
    getPartyById,
    getSiteById,
  } = useLedger();

  const [reportFilter, setReportFilter] = useState<ReportFilterSpec>({
    scope: 'all_customers',
  });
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

  const validateSelectedFilter = (): boolean => {
    if (reportFilter.scope === 'customer' && !reportFilter.partyId) {
      setStatusMessage({ type: 'error', text: t('selectCustomerForReport') });
      return false;
    }
    if (reportFilter.scope === 'supplier' && !reportFilter.partyId) {
      setStatusMessage({ type: 'error', text: t('selectSupplierForReport') });
      return false;
    }
    if (reportFilter.scope === 'site' && !reportFilter.siteId) {
      setStatusMessage({ type: 'error', text: t('selectSiteForReport') });
      return false;
    }
    return true;
  };

  const handleOpenExport = (format: ExportFormat) => {
    setStatusMessage(null);
    if (!validateSelectedFilter()) return;
    setPendingFormat(format);
  };

  const handleExport = async (
    format: ExportFormat,
    period: ExportPeriod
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
        reportFilter
      );
      const periodLabel =
        exportPeriodOptions.find((p) => p.key === period)?.label ?? period;

      setStatusMessage({
        type: 'success',
        text: t('reportReadyMsg', {
          period: periodLabel,
          format: format === 'pdf' ? 'PDF' : t('csvExcel'),
          filename,
        }),
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : t('errExportReport', { format: format.toUpperCase() }),
      });
    } finally {
      setExportingFormat(null);
    }
  };

  const recentTransactions = [...scoped.transactions]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const recentSiteEntries = [...scoped.siteEntries]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 5);

  const previewDateSummary = scoped.dateWiseSummary.slice(0, 5);
  const previewPendingReceivables = scoped.pendingReceivables.slice(0, 5);
  const previewPendingPayables = scoped.pendingPayables.slice(0, 5);

  const openSectionDetails = (
    route:
      | '/reports/date-summary'
      | '/reports/pending-collections'
      | '/reports/pending-payments'
      | '/reports/site-bills'
      | '/reports/recent-entries'
  ) => {
    router.push({
      pathname: route,
      params: {
        scope: reportFilter.scope,
        ...(reportFilter.partyId ? { partyId: reportFilter.partyId } : {}),
        ...(reportFilter.siteId ? { siteId: reportFilter.siteId } : {}),
      },
    });
  };

  const showCustomerKpis =
    reportFilter.scope === 'all' ||
    reportFilter.scope === 'all_customers' ||
    reportFilter.scope === 'customer' ||
    reportFilter.scope === 'site';

  const showSupplierKpi =
    reportFilter.scope === 'all' ||
    reportFilter.scope === 'all_suppliers' ||
    reportFilter.scope === 'supplier';

  const showSitesKpi =
    reportFilter.scope === 'all' ||
    reportFilter.scope === 'site' ||
    reportFilter.scope === 'all_customers' ||
    reportFilter.scope === 'customer' ||
    reportFilter.scope === 'all_suppliers' ||
    reportFilter.scope === 'supplier';

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('reportsAndSummary')}
        subtitle={`${scoped.scopeLabel} • ${scoped.transactions.length} entries`}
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
          <ReportFilterBar
            value={reportFilter}
            onChange={(next) => {
              setReportFilter(next);
              setStatusMessage(null);
            }}
            customers={customers}
            suppliers={suppliers}
            sites={sites}
          />

          {showCustomerKpis ? (
            <SummaryCard
              leftLabel={t('customerReceivable')}
              leftAmount={scoped.summary.youWillGet}
              leftTone="get"
              rightLabel={t('totalPayable')}
              rightAmount={scoped.summary.youWillGive}
              rightTone="give"
            />
          ) : (
            <SummaryCard
              leftLabel={t('advancePaid')}
              leftAmount={scoped.summary.totalPaidToSuppliers}
              leftTone="get"
              rightLabel={t('totalPayable')}
              rightAmount={scoped.summary.youWillGive}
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
                  {t('exportShareReport')}
                </Text>
                <Text style={[styles.exportSub, { color: theme.textSecondary }]}>
                  {t('exportShareReportSub')}
                </Text>
              </View>
            </View>
            <View style={styles.exportBtns}>
              <Pressable
                onPress={() => handleOpenExport('pdf')}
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
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                    style={[styles.exportBtnText, { color: theme.give }]}>
                    {exportingFormat === 'pdf' ? t('creating') : t('pdfReport')}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.exportBtnHint, { color: theme.textSecondary }]}>
                    {t('styledStatement')}
                  </Text>
                </View>
              </Pressable>

              <Pressable
                onPress={() => handleOpenExport('csv')}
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
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.78}
                    style={[styles.exportBtnText, { color: theme.get }]}>
                    {exportingFormat === 'csv' ? t('creating') : t('csvExcel')}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[styles.exportBtnHint, { color: theme.textSecondary }]}>
                    {t('shareableSheet')}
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

          {showSupplierKpi ? (
            <View
              style={[
                styles.netBanner,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.netLabel, { color: theme.textSecondary }]}>
                  {t('totalPaidToSuppliers')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[styles.netAmount, { color: theme.primary }]}>
                  {formatCurrency(scoped.summary.totalPaidToSuppliers)}
                </Text>
              </View>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/(tabs)/parties',
                    params: { segment: 'supplier' },
                  })
                }
                style={[styles.netPill, { backgroundColor: theme.primaryLight }]}>
                <Text style={[styles.netPillText, { color: theme.primary }]}>
                  {t('viewSuppliers')}
                </Text>
              </Pressable>
            </View>
          ) : null}

          {showSitesKpi ? (
            <Pressable
              onPress={() => router.push('/(tabs)/sites')}
              style={[
                styles.netBanner,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.netLabel, { color: theme.textSecondary }]}>
                  {t('builderSitesTotal', {
                    count: scoped.sites.length,
                    unit:
                      scoped.sites.length === 1
                        ? t('siteSingular')
                        : t('sitePlural'),
                  })}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[
                    styles.netAmount,
                    {
                      color:
                        scoped.sitesTotalAmount > 0
                          ? theme.get
                          : scoped.sitesTotalAmount < 0
                            ? theme.give
                            : theme.text,
                    },
                  ]}>
                  {formatSignedCurrency(scoped.sitesTotalAmount)}
                </Text>
              </View>
              <View
                style={[styles.netPill, { backgroundColor: theme.primaryLight }]}>
                <Text style={[styles.netPillText, { color: theme.primary }]}>
                  {t('viewSites')}
                </Text>
              </View>
            </Pressable>
          ) : null}

          {/* Total Getting / Giving & Total Net Sum Card */}
          <View
            style={[
              styles.netSummaryCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.netSummaryRow}>
              <View style={styles.netSummaryCell}>
                <Text
                  numberOfLines={2}
                  style={[styles.netCellLabel, { color: theme.textSecondary }]}>
                  {reportFilter.scope === 'all_suppliers' ||
                  reportFilter.scope === 'supplier'
                    ? t('paymentLabel')
                    : t('gettingCol')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[styles.netCellValue, { color: theme.get }]}>
                  {formatCurrency(scoped.totalGetting)}
                </Text>
              </View>
              <View style={[styles.vDivider, { backgroundColor: theme.border }]} />
              <View style={styles.netSummaryCell}>
                <Text
                  numberOfLines={2}
                  style={[styles.netCellLabel, { color: theme.textSecondary }]}>
                  {reportFilter.scope === 'all_suppliers' ||
                  reportFilter.scope === 'supplier'
                    ? t('purchaseLabel')
                    : t('givingCol')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[styles.netCellValue, { color: theme.give }]}>
                  {formatCurrency(scoped.totalGiving)}
                </Text>
              </View>
              <View style={[styles.vDivider, { backgroundColor: theme.border }]} />
              <View style={styles.netSummaryCell}>
                <Text
                  numberOfLines={2}
                  style={[styles.netCellLabel, { color: theme.textSecondary }]}>
                  {t('totalNetSumLabel')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.7}
                  style={[
                    styles.netCellValue,
                    {
                      color:
                        scoped.totalNetSum >= 0 ? theme.get : theme.give,
                    },
                  ]}>
                  {scoped.totalNetSum >= 0 ? '+' : '-'}
                  {formatCurrency(scoped.totalNetSum)}
                </Text>
              </View>
            </View>
          </View>

          {/* Date-wise Getting & Giving Summary Table */}
          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('dateWiseSummaryTitle')}
              </Text>
              <Pressable
                onPress={() => openSectionDetails('/reports/date-summary')}
                style={({ pressed }) => [
                  styles.viewAllBtn,
                  {
                    backgroundColor: theme.primaryLight,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}>
                <Text style={[styles.viewAllText, { color: theme.primary }]}>
                  {t('viewAll')} ({scoped.dateWiseSummary.length})
                </Text>
                <AppIcon name="chevronRight" size={14} color={theme.primary} />
              </Pressable>
            </View>
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View
                style={[
                  styles.tableHeaderRow,
                  {
                    backgroundColor: theme.backgroundElement,
                    borderBottomColor: theme.border,
                  },
                ]}>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[
                    styles.tableHeaderText,
                    styles.colDate,
                    { color: theme.textSecondary },
                  ]}>
                  {t('dateLabel')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[
                    styles.tableHeaderText,
                    styles.colNum,
                    { color: theme.get },
                  ]}>
                  {reportFilter.scope === 'all_suppliers' ||
                  reportFilter.scope === 'supplier'
                    ? t('paymentLabel')
                    : t('gettingCol')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[
                    styles.tableHeaderText,
                    styles.colNum,
                    { color: theme.give },
                  ]}>
                  {reportFilter.scope === 'all_suppliers' ||
                  reportFilter.scope === 'supplier'
                    ? t('purchaseLabel')
                    : t('givingCol')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[
                    styles.tableHeaderText,
                    styles.colNum,
                    { color: theme.text },
                  ]}>
                  {t('netCol')}
                </Text>
              </View>

              {scoped.dateWiseSummary.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  {t('noDateEntriesYet')}
                </Text>
              ) : (
                <>
                  {previewDateSummary.map((day, idx) => (
                    <View
                      key={day.dateKey}
                      style={[
                        styles.tableRow,
                        idx > 0 && {
                          borderTopWidth: 1,
                          borderTopColor: theme.border,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.tableCellText,
                          styles.colDate,
                          { color: theme.text },
                        ]}
                        numberOfLines={1}>
                        {formatShortDate(day.dateIso, language)}
                      </Text>
                      <Text
                        style={[
                          styles.tableCellNum,
                          styles.colNum,
                          { color: theme.get },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.7}>
                        {formatCurrency(day.getting)}
                      </Text>
                      <Text
                        style={[
                          styles.tableCellNum,
                          styles.colNum,
                          { color: theme.give },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.7}>
                        {formatCurrency(day.giving)}
                      </Text>
                      <Text
                        style={[
                          styles.tableCellNum,
                          styles.colNum,
                          { color: day.net >= 0 ? theme.get : theme.give },
                        ]}
                        numberOfLines={1}
                        adjustsFontSizeToFit
                        minimumFontScale={0.7}>
                        {day.net >= 0 ? '+' : '-'}
                        {formatCurrency(day.net)}
                      </Text>
                    </View>
                  ))}

                  <View
                    style={[
                      styles.tableFooterRow,
                      {
                        backgroundColor: theme.backgroundElement,
                        borderTopColor: theme.border,
                      },
                    ]}>
                    <Text
                      numberOfLines={1}
                      style={[
                        styles.tableFooterText,
                        styles.colDate,
                        { color: theme.text },
                      ]}>
                      {t('totalSumRow')}
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      style={[
                        styles.tableFooterNum,
                        styles.colNum,
                        { color: theme.get },
                      ]}>
                      {formatCurrency(scoped.totalGetting)}
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      style={[
                        styles.tableFooterNum,
                        styles.colNum,
                        { color: theme.give },
                      ]}>
                      {formatCurrency(scoped.totalGiving)}
                    </Text>
                    <Text
                      numberOfLines={1}
                      adjustsFontSizeToFit
                      minimumFontScale={0.7}
                      style={[
                        styles.tableFooterNum,
                        styles.colNum,
                        {
                          color:
                            scoped.totalNetSum >= 0 ? theme.get : theme.give,
                        },
                      ]}>
                      {scoped.totalNetSum >= 0 ? '+' : '-'}
                      {formatCurrency(scoped.totalNetSum)}
                    </Text>
                  </View>
                </>
              )}
            </View>
          </View>

          {[
            ...(showCustomerKpis
              ? [
                  {
                    key: 'collections' as const,
                    title: t('pendingCollections', {
                      count: scoped.pendingReceivables.length,
                    }),
                    totalCount: scoped.pendingReceivables.length,
                    rows: previewPendingReceivables,
                    route: '/reports/pending-collections' as const,
                    amountColor: theme.get,
                    emptyLabel: t('allBalancesSettled'),
                    showPartyType: false,
                  },
                ]
              : []),
            ...(showSupplierKpi || showCustomerKpis
              ? [
                  {
                    key: 'payments' as const,
                    title: t('pendingPayments', {
                      count: scoped.pendingPayables.length,
                    }),
                    totalCount: scoped.pendingPayables.length,
                    rows: previewPendingPayables,
                    route: '/reports/pending-payments' as const,
                    amountColor: theme.give,
                    emptyLabel: t('allPaymentsSettled'),
                    showPartyType: true,
                  },
                ]
              : []),
          ].map((sec) => (
            <View key={sec.key} style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {sec.title}
                </Text>
                <Pressable
                  onPress={() => openSectionDetails(sec.route)}
                  style={({ pressed }) => [
                    styles.viewAllBtn,
                    {
                      backgroundColor: theme.primaryLight,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <Text style={[styles.viewAllText, { color: theme.primary }]}>
                    {t('viewAll')} ({sec.totalCount})
                  </Text>
                  <AppIcon name="chevronRight" size={14} color={theme.primary} />
                </Pressable>
              </View>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                {sec.rows.length === 0 ? (
                  <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                    {sec.emptyLabel}
                  </Text>
                ) : (
                  sec.rows.map((party, idx) => (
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
                          {sec.showPartyType
                            ? `${party.type === 'supplier' ? t('supplierLabel') : t('customerLabel')} • +91 ${party.phone}`
                            : `+91 ${party.phone}`}
                        </Text>
                      </View>
                      <View style={styles.rowRight}>
                        <Text style={[styles.rowAmount, { color: sec.amountColor }]}>
                          {formatCurrency(party.balance)}
                        </Text>
                        <AppIcon name="chevronRight" size={16} color={theme.textSecondary} />
                      </View>
                    </Pressable>
                  ))
                )}
              </View>
            </View>
          ))}

          {showSitesKpi && scoped.siteEntries.length > 0 ? (
            <View style={styles.section}>
              <View style={styles.sectionHeaderRow}>
                <Text style={[styles.sectionTitle, { color: theme.text }]}>
                  {t('siteBillsBreakdown', { count: scoped.siteEntries.length })}
                </Text>
                <Pressable
                  onPress={() => openSectionDetails('/reports/site-bills')}
                  style={({ pressed }) => [
                    styles.viewAllBtn,
                    {
                      backgroundColor: theme.primaryLight,
                      opacity: pressed ? 0.75 : 1,
                    },
                  ]}>
                  <Text style={[styles.viewAllText, { color: theme.primary }]}>
                    {t('viewAll')} ({scoped.siteEntries.length})
                  </Text>
                  <AppIcon name="chevronRight" size={14} color={theme.primary} />
                </Pressable>
              </View>
              <View
                style={[
                  styles.card,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                {recentSiteEntries.map((entry, idx) => {
                  const s = getSiteById(entry.siteId);
                  const cust = entry.customerId ? getPartyById(entry.customerId) : undefined;
                  const isGot = entry.type === 'got';
                  const isEntrySupplier = cust?.type === 'supplier';
                  const entryColor = isEntrySupplier
                    ? isGot
                      ? theme.give
                      : theme.get
                    : isGot
                      ? theme.get
                      : theme.give;
                  const entryPrefix = isEntrySupplier
                    ? isGot
                      ? `${t('purchaseLabel')} `
                      : `${t('paymentLabel')} `
                    : isGot
                      ? t('gotPrefix')
                      : t('gavePrefix');
                  return (
                    <View
                      key={entry.id}
                      style={[
                        styles.row,
                        idx > 0 && { borderTopWidth: 1, borderTopColor: theme.border },
                      ]}>
                      <View style={styles.rowLeft}>
                        <Text style={[styles.rowTitle, { color: theme.text }]}>
                          {s?.name ?? t('sitesTitle')}
                          {cust ? ` • ${cust.name}` : ''}
                        </Text>
                        <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                          {formatShortDate(entry.date, language)}
                          {entry.note ? ` • ${entry.note}` : ''}
                        </Text>
                      </View>
                      <Text
                        style={[
                          styles.rowAmount,
                          { color: entryColor },
                        ]}>
                        {entryPrefix}
                        {formatCurrency(entry.amount)}
                      </Text>
                    </View>
                  );
                })}
              </View>
            </View>
          ) : null}

          <View style={styles.section}>
            <View style={styles.sectionHeaderRow}>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {t('recentEntries')}
              </Text>
              <Pressable
                onPress={() => openSectionDetails('/reports/recent-entries')}
                style={({ pressed }) => [
                  styles.viewAllBtn,
                  {
                    backgroundColor: theme.primaryLight,
                    opacity: pressed ? 0.75 : 1,
                  },
                ]}>
                <Text style={[styles.viewAllText, { color: theme.primary }]}>
                  {t('viewAll')} ({scoped.transactions.length})
                </Text>
                <AppIcon name="chevronRight" size={14} color={theme.primary} />
              </Pressable>
            </View>
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              {recentTransactions.length === 0 ? (
                <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                  {t('noTransactionsRecordedYet')}
                </Text>
              ) : (
                recentTransactions.map((tx, idx) => {
                  const party = getPartyById(tx.partyId);
                  const siteObj = tx.siteId ? getSiteById(tx.siteId) : undefined;
                  const isGave = tx.type === 'gave';
                  const isSupplier = party?.type === 'supplier';
                  const label = isSupplier
                    ? isGave
                      ? `${t('paymentLabel')} `
                      : `${t('purchaseLabel')} `
                    : isGave
                      ? t('gavePrefix')
                      : t('gotPrefix');
                  const amountColor = isSupplier
                    ? isGave
                      ? theme.get
                      : theme.give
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
                          {party?.name ?? t('customerOrSupplierFallback')}
                          {siteObj ? ` • ${siteObj.name}` : ''}
                        </Text>
                        <Text style={[styles.rowSub, { color: theme.textSecondary }]}>
                          {formatShortDate(tx.date, language)} •{' '}
                          {formatPaymentMethod(tx.paymentMethod, language)}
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
            <ScrollView
              showsVerticalScrollIndicator={false}
              contentContainerStyle={styles.modalScrollContent}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {pendingFormat === 'pdf'
                  ? t('exportPdfModalTitle')
                  : t('exportCsvModalTitle')}
              </Text>
              <Text style={[styles.modalSub, { color: theme.textSecondary }]}>
                {scoped.scopeLabel} • {t('selectTimeRangeSub')}
              </Text>

              <View style={styles.periodList}>
                {exportPeriodOptions.map((option) => (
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
                  {t('cancel')}
                </Text>
              </Pressable>
            </ScrollView>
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
    flexWrap: 'wrap',
    gap: 10,
  },
  exportBtn: {
    flex: 1,
    minWidth: 136,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 11,
  },
  exportBtnIconWrap: {
    flexShrink: 0,
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  exportBtnMeta: {
    flex: 1,
    minWidth: 0,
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
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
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
    flexShrink: 0,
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
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sectionTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 16,
    fontWeight: '700',
  },
  viewAllBtn: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radius.full,
  },
  viewAllText: {
    fontSize: 12,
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
    maxHeight: '88%',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  modalScrollContent: {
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
  netSummaryCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.two,
  },
  netSummaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  netSummaryCell: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 4,
  },
  vDivider: {
    width: 1,
    height: 36,
  },
  netCellLabel: {
    fontSize: 11,
    fontWeight: '600',
    textAlign: 'center',
  },
  netCellValue: {
    fontSize: 15,
    fontWeight: '800',
    textAlign: 'center',
  },
  tableHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.two + 4,
    paddingVertical: 10,
    borderBottomWidth: 1,
  },
  tableHeaderText: {
    fontSize: 11,
    fontWeight: '700',
  },
  tableRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.two + 4,
    paddingVertical: 10,
  },
  tableCellText: {
    fontSize: 12,
    fontWeight: '600',
  },
  tableCellNum: {
    fontSize: 12,
    fontWeight: '700',
  },
  tableFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Spacing.two + 4,
    paddingVertical: 11,
    borderTopWidth: 1,
  },
  tableFooterText: {
    fontSize: 12,
    fontWeight: '800',
  },
  tableFooterNum: {
    fontSize: 12,
    fontWeight: '800',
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
});
