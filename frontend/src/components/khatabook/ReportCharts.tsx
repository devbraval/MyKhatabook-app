import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { PieChart, type PieSlice } from '@/components/khatabook/PieChart';
import { Radius, Spacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';
import {
  FrequentPartyItem,
  MonthlyBreakdownItem,
  PaymentMethod,
  PaymentMethodTotals,
} from '@/types/khatabook';
import {
  formatCurrency,
  formatPaymentMethod,
  PAYMENT_METHODS,
} from '@/utils/format';

interface ReportChartsProps {
  mode?: 'parties' | 'cashbook';
  monthlyBreakdown: MonthlyBreakdownItem[];
  receivedBreakdown?: PaymentMethodTotals;
  paidBreakdown?: PaymentMethodTotals;
  creditGivenBreakdown?: PaymentMethodTotals;
  frequentParties?: FrequentPartyItem[];
}

const METHOD_COLORS: Record<PaymentMethod, string> = {
  cash: '#16A34A',
  upi: '#2563EB',
  net_banking: '#7C3AED',
  card: '#EA580C',
  other: '#64748B',
};

const MONTH_COLORS = [
  '#2563EB',
  '#16A34A',
  '#7C3AED',
  '#EA580C',
  '#0891B2',
  '#DB2777',
  '#D97706',
  '#4F46E5',
];

function formatAxisCompact(value: number): string {
  if (value === 0) return '₹0';
  if (value >= 100000) {
    const l = value / 100000;
    return `₹${Number.isInteger(l) ? l : l.toFixed(1)}L`;
  }
  if (value >= 1000) {
    const k = value / 1000;
    return `₹${Number.isInteger(k) ? k : k.toFixed(1)}k`;
  }
  return `₹${Math.round(value)}`;
}

function niceScaleMax(rawMax: number): number {
  if (rawMax <= 0) return 1000;
  const magnitude = Math.pow(10, Math.floor(Math.log10(rawMax)));
  const normalized = rawMax / magnitude;
  let niceNorm = 10;
  if (normalized <= 1) niceNorm = 1;
  else if (normalized <= 2) niceNorm = 2;
  else if (normalized <= 4) niceNorm = 4;
  else if (normalized <= 5) niceNorm = 5;
  else if (normalized <= 8) niceNorm = 8;
  return niceNorm * magnitude;
}

const PLOT_HEIGHT = 148;
const VALUE_HEADROOM = 20;

export function ReportCharts({
  mode = 'parties',
  monthlyBreakdown,
  receivedBreakdown,
  paidBreakdown,
  creditGivenBreakdown,
  frequentParties = [],
}: ReportChartsProps) {
  const theme = useTheme();
  const { language, t } = useLanguage();
  const isCashbook = mode === 'cashbook';
  const [selectedMonth, setSelectedMonth] = useState<string | null>(null);
  const [chartView, setChartView] = useState<'pie' | 'bar'>('pie');
  const [pieScope, setPieScope] = useState<'month' | 'compare'>('month');
  const [barMetric, setBarMetric] = useState<
    'all' | 'received' | 'paid' | 'credit'
  >('all');
  const [partyMetric, setPartyMetric] = useState<'count' | 'amount'>('count');
  const [methodMode, setMethodMode] = useState<
    'received' | 'paid' | 'creditGiven'
  >('received');
  const [plotWidth, setPlotWidth] = useState(0);
  const barAnim = useRef(new Animated.Value(1)).current;

  const monthColWidth =
    plotWidth > 0 ? Math.max(76, Math.floor((plotWidth - 16) / 3)) : 82;

  useEffect(() => {
    if (isCashbook && methodMode === 'creditGiven') {
      setMethodMode('received');
    }
    if (isCashbook && barMetric === 'credit') {
      setBarMetric('all');
    }
  }, [isCashbook, methodMode, barMetric]);

  useEffect(() => {
    if (chartView !== 'bar') return;
    barAnim.setValue(0.15);
    Animated.timing(barAnim, {
      toValue: 1,
      duration: 320,
      useNativeDriver: false,
    }).start();
  }, [chartView, barMetric, mode, monthlyBreakdown.length, barAnim]);

  useEffect(() => {
    if (monthlyBreakdown.length === 0) {
      setSelectedMonth(null);
      return;
    }
    const exists = monthlyBreakdown.some((m) => m.month === selectedMonth);
    if (!exists) {
      setSelectedMonth(monthlyBreakdown[monthlyBreakdown.length - 1].month);
    }
  }, [monthlyBreakdown, selectedMonth]);

  const activeMonthItem =
    monthlyBreakdown.find((m) => m.month === selectedMonth) ??
    monthlyBreakdown[monthlyBreakdown.length - 1];

  const rawMax = Math.max(
    0,
    ...monthlyBreakdown.flatMap((m) => {
      if (barMetric === 'received') return [m.received];
      if (barMetric === 'paid') return [m.paid];
      if (barMetric === 'credit') return [m.customerCredit];
      return isCashbook
        ? [m.received, m.paid]
        : [m.received, m.paid, m.customerCredit];
    })
  );
  const scaleMax = niceScaleMax(rawMax);
  const yTicks = [scaleMax, scaleMax * 0.75, scaleMax * 0.5, scaleMax * 0.25, 0];

  const activeMethodTotals =
    methodMode === 'received'
      ? receivedBreakdown
      : methodMode === 'paid'
        ? paidBreakdown
        : creditGivenBreakdown;
  const methodGrandTotal = activeMethodTotals?.total ?? 0;

  const activeNetCashflow = activeMonthItem
    ? activeMonthItem.received - activeMonthItem.paid
    : 0;

  const selectedMonthPieSlices: PieSlice[] = activeMonthItem
    ? isCashbook
      ? [
          {
            key: 'received',
            label: t('cashInLabel'),
            value: activeMonthItem.received,
            color: theme.get,
          },
          {
            key: 'paid',
            label: t('cashOutLabel'),
            value: activeMonthItem.paid,
            color: theme.give,
          },
        ]
      : [
          {
            key: 'received',
            label: t('receivedLabel'),
            value: activeMonthItem.received,
            color: theme.get,
          },
          {
            key: 'paid',
            label: t('paidLabel'),
            value: activeMonthItem.paid,
            color: theme.primary,
          },
          {
            key: 'credit',
            label: t('creditGivenLabel'),
            value: activeMonthItem.customerCredit,
            color: theme.give,
          },
        ]
    : [];

  const compareMonthsPieSlices: PieSlice[] = monthlyBreakdown.map((item, idx) => ({
    key: item.month,
    label: item.label,
    value: item.received + item.paid + item.customerCredit,
    color: MONTH_COLORS[idx % MONTH_COLORS.length],
  }));

  const frequentPartySlices: PieSlice[] = frequentParties.map((item, idx) => ({
    key: item.partyId,
    label: item.name,
    value: partyMetric === 'count' ? item.txCount : item.totalAmount,
    color: MONTH_COLORS[idx % MONTH_COLORS.length],
  }));

  const totalPartyTxCount = frequentParties.reduce((s, p) => s + p.txCount, 0);

  return (
    <View style={styles.wrapper}>
      {/* Month-wise Chart (Pie & Bar) */}
      <View
        style={[
          styles.chartCard,
          { backgroundColor: theme.surface },
        ]}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextCol}>
            <Text style={[styles.chartTitle, { color: theme.text }]}>
              {isCashbook ? t('cashbookMonthChart') : t('partiesMonthChart')}
            </Text>
            <Text style={[styles.chartSub, { color: theme.textSecondary }]}>
              {chartView === 'pie'
                ? pieScope === 'month'
                  ? t('breakdownSelectedMonth')
                  : t('shareTotalActivityMonth')
                : t('tapMonthBarInspect')}
            </Text>
          </View>

          <View style={styles.toggleRow}>
            {(['pie', 'bar'] as const).map((view) => {
              const active = chartView === view;
              return (
                <Pressable
                  key={view}
                  onPress={() => setChartView(view)}
                  style={[
                    styles.toggleChip,
                    {
                      backgroundColor: active
                        ? theme.primaryLight
                        : theme.backgroundElement,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.toggleChipText,
                      { color: active ? theme.primary : theme.textSecondary },
                    ]}>
                    {view === 'pie' ? t('pieChart') : t('barChart')}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        {monthlyBreakdown.length === 0 ? (
          <View
            style={[
              styles.emptyBox,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}>
            <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
              {t('noMonthlyEntriesYet')}
            </Text>
          </View>
        ) : chartView === 'pie' ? (
          <>
            <View style={styles.pieControlsRow}>
              <View style={styles.toggleRow}>
                {(
                  [
                    { key: 'month', label: t('selectedMonth') },
                    { key: 'compare', label: t('allMonths') },
                  ] as const
                ).map((tab) => {
                  const active = pieScope === tab.key;
                  return (
                    <Pressable
                      key={tab.key}
                      onPress={() => setPieScope(tab.key)}
                      style={[
                        styles.subChip,
                        {
                          backgroundColor: active
                            ? theme.primary
                            : theme.backgroundElement,
                        },
                      ]}>
                      <Text
                        style={[
                          styles.subChipText,
                          {
                            color: active
                              ? theme.primaryText
                              : theme.textSecondary,
                          },
                        ]}>
                        {tab.label}
                      </Text>
                    </Pressable>
                  );
                })}
              </View>

              {pieScope === 'month' ? (
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  contentContainerStyle={styles.monthPillsScroll}>
                  {monthlyBreakdown.map((m) => {
                    const active = m.month === activeMonthItem?.month;
                    return (
                      <Pressable
                        key={m.month}
                        onPress={() => setSelectedMonth(m.month)}
                        style={[
                          styles.monthPill,
                          {
                            backgroundColor: active
                              ? theme.primaryLight
                              : theme.background,
                            borderColor: active ? theme.primary : theme.border,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.monthPillText,
                            {
                              color: active
                                ? theme.primary
                                : theme.textSecondary,
                            },
                          ]}>
                          {m.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              ) : null}
            </View>

            <PieChart
              slices={
                pieScope === 'month'
                  ? selectedMonthPieSlices
                  : compareMonthsPieSlices
              }
              centerTitle={
                pieScope === 'month' ? activeMonthItem?.label : t('allMonths')
              }
            />
          </>
        ) : (
          <>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.barMetricChips}>
              {(
                isCashbook
                  ? ([
                      { key: 'all', label: t('allMetrics') },
                      { key: 'received', label: t('cashInLabel') },
                      { key: 'paid', label: t('cashOutLabel') },
                    ] as const)
                  : ([
                      { key: 'all', label: t('allMetrics') },
                      { key: 'received', label: t('receivedLabel') },
                      { key: 'paid', label: t('paidLabel') },
                      { key: 'credit', label: t('creditGivenLabel') },
                    ] as const)
              ).map((chip) => {
                const active = barMetric === chip.key;
                return (
                  <Pressable
                    key={chip.key}
                    onPress={() => setBarMetric(chip.key)}
                    style={[
                      styles.subChip,
                      {
                        backgroundColor: active
                          ? theme.primary
                          : theme.backgroundElement,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.subChipText,
                        {
                          color: active
                            ? theme.primaryText
                            : theme.textSecondary,
                        },
                      ]}>
                      {chip.label}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <View style={styles.legendRow}>
              {(barMetric === 'all' || barMetric === 'received') ? (
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: theme.get }]} />
                  <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                    {isCashbook ? t('cashInLabel') : t('receivedLabel')}
                  </Text>
                </View>
              ) : null}
              {(barMetric === 'all' || barMetric === 'paid') ? (
                <View style={styles.legendItem}>
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: isCashbook ? theme.give : theme.primary },
                    ]}
                  />
                  <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                    {isCashbook ? t('cashOutLabel') : t('paidLabel')}
                  </Text>
                </View>
              ) : null}
              {!isCashbook && (barMetric === 'all' || barMetric === 'credit') ? (
                <View style={styles.legendItem}>
                  <View style={[styles.dot, { backgroundColor: theme.give }]} />
                  <Text style={[styles.legendText, { color: theme.textSecondary }]}>
                    {t('creditShortLabel')}
                  </Text>
                </View>
              ) : null}
            </View>

            <View style={styles.plotOuter}>
              <View style={styles.yAxisCol}>
                {yTicks.map((tick, idx) => (
                  <Text
                    key={idx}
                    style={[styles.yTickLabel, { color: theme.textSecondary }]}>
                    {formatAxisCompact(tick)}
                  </Text>
                ))}
              </View>

              <View
                style={styles.plotArea}
                onLayout={(e) => {
                  const w = Math.round(e.nativeEvent.layout.width);
                  if (w > 0 && w !== plotWidth) {
                    setPlotWidth(w);
                  }
                }}>
                <ScrollView
                  horizontal
                  showsHorizontalScrollIndicator={monthlyBreakdown.length > 3}
                  decelerationRate="fast"
                  contentContainerStyle={styles.barsScrollContent}>
                  {monthlyBreakdown.map((item) => {
                    const isSelected = item.month === activeMonthItem?.month;
                    const recH =
                      item.received > 0
                        ? Math.max(6, Math.round((item.received / scaleMax) * PLOT_HEIGHT))
                        : 3;
                    const paidH =
                      item.paid > 0
                        ? Math.max(6, Math.round((item.paid / scaleMax) * PLOT_HEIGHT))
                        : 3;
                    const creditH =
                      item.customerCredit > 0
                        ? Math.max(
                            6,
                            Math.round((item.customerCredit / scaleMax) * PLOT_HEIGHT)
                          )
                        : 3;

                    const showSingleFocus = barMetric !== 'all';
                    const barW = showSingleFocus ? 28 : 18;
                    const focusValue =
                      barMetric === 'received'
                        ? item.received
                        : barMetric === 'paid'
                          ? item.paid
                          : item.customerCredit;

                    return (
                      <Pressable
                        key={item.month}
                        onPress={() => setSelectedMonth(item.month)}
                        style={[
                          styles.monthCol,
                          {
                            width: monthColWidth,
                            opacity: isSelected ? 1 : 0.72,
                          },
                        ]}>
                        <View style={styles.barGroup}>
                          {(barMetric === 'all' || barMetric === 'received') ? (
                            <View style={styles.barColWrap}>
                              {(isSelected || showSingleFocus) && item.received > 0 ? (
                                <Text
                                  style={[styles.barValueTag, { color: theme.get }]}
                                  numberOfLines={1}>
                                  {formatAxisCompact(item.received)}
                                </Text>
                              ) : null}
                              <Animated.View
                                style={[
                                  styles.bar,
                                  {
                                    width: barW,
                                    height: barAnim.interpolate({
                                      inputRange: [0, 1],
                                      outputRange: [0, recH],
                                    }),
                                    backgroundColor:
                                      item.received > 0 ? theme.get : theme.border,
                                  },
                                ]}
                              />
                            </View>
                          ) : null}

                          {(barMetric === 'all' || barMetric === 'paid') ? (
                            <View style={styles.barColWrap}>
                              {(isSelected || showSingleFocus) && item.paid > 0 ? (
                                <Text
                                  style={[
                                    styles.barValueTag,
                                    { color: isCashbook ? theme.give : theme.primary },
                                  ]}
                                  numberOfLines={1}>
                                  {formatAxisCompact(item.paid)}
                                </Text>
                              ) : null}
                              <Animated.View
                                style={[
                                  styles.bar,
                                  {
                                    width: barW,
                                    height: barAnim.interpolate({
                                      inputRange: [0, 1],
                                      outputRange: [0, paidH],
                                    }),
                                    backgroundColor:
                                      item.paid > 0
                                        ? isCashbook
                                          ? theme.give
                                          : theme.primary
                                        : theme.border,
                                  },
                                ]}
                              />
                            </View>
                          ) : null}

                          {!isCashbook &&
                          (barMetric === 'all' || barMetric === 'credit') ? (
                            <View style={styles.barColWrap}>
                              {(isSelected || showSingleFocus) &&
                              item.customerCredit > 0 ? (
                                <Text
                                  style={[styles.barValueTag, { color: theme.give }]}
                                  numberOfLines={1}>
                                  {formatAxisCompact(item.customerCredit)}
                                </Text>
                              ) : null}
                              <Animated.View
                                style={[
                                  styles.bar,
                                  {
                                    width: barW,
                                    height: barAnim.interpolate({
                                      inputRange: [0, 1],
                                      outputRange: [0, creditH],
                                    }),
                                    backgroundColor:
                                      item.customerCredit > 0
                                        ? theme.give
                                        : theme.border,
                                  },
                                ]}
                              />
                            </View>
                          ) : null}
                        </View>
                        <Text
                          style={[
                            styles.monthLabel,
                            {
                              color: isSelected
                                ? theme.primary
                                : theme.textSecondary,
                              fontWeight: isSelected ? '700' : '600',
                            },
                          ]}>
                          {showSingleFocus && focusValue === 0
                            ? `${item.label.split(' ')[0]}`
                            : item.label}
                        </Text>
                        <View
                          style={[
                            styles.activeMonthDot,
                            {
                              backgroundColor: isSelected
                                ? theme.primary
                                : 'transparent',
                            },
                          ]}
                        />
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            </View>

            {activeMonthItem ? (
              <View
                style={[
                  styles.monthDetailCard,
                  {
                    backgroundColor: theme.backgroundElement,
                  },
                ]}>
                <View style={styles.monthDetailTop}>
                  <Text style={[styles.detailMonthTitle, { color: theme.text }]}>
                    {t('summarySuffix', { month: activeMonthItem.label })}
                  </Text>
                  <Text
                    style={[
                      styles.netChipText,
                      {
                        color: activeNetCashflow >= 0 ? theme.get : theme.give,
                      },
                    ]}>
                    {t('netLabel')}: {activeNetCashflow >= 0 ? '+' : '-'}
                    {formatCurrency(activeNetCashflow)}
                  </Text>
                </View>

                <View style={styles.detailGrid}>
                  <View style={styles.detailCell}>
                    <Text style={[styles.detailCellLabel, { color: theme.textSecondary }]}>
                      {isCashbook ? t('cashInLabel') : t('receivedLabel')}
                    </Text>
                    <Text style={[styles.detailCellVal, { color: theme.get }]}>
                      {formatCurrency(activeMonthItem.received)}
                    </Text>
                  </View>
                  <View style={styles.detailCell}>
                    <Text style={[styles.detailCellLabel, { color: theme.textSecondary }]}>
                      {isCashbook ? t('cashOutLabel') : t('paidLabel')}
                    </Text>
                    <Text
                      style={[
                        styles.detailCellVal,
                        { color: isCashbook ? theme.give : theme.primary },
                      ]}>
                      {formatCurrency(activeMonthItem.paid)}
                    </Text>
                  </View>
                  {!isCashbook ? (
                    <View style={styles.detailCell}>
                      <Text style={[styles.detailCellLabel, { color: theme.textSecondary }]}>
                        {t('creditGivenLabel')}
                      </Text>
                      <Text style={[styles.detailCellVal, { color: theme.give }]}>
                        {formatCurrency(activeMonthItem.customerCredit)}
                      </Text>
                    </View>
                  ) : null}
                </View>
              </View>
            ) : null}
          </>
        )}
      </View>

      {/* 2nd Pie Chart in Parties Report: Most Frequently Transacting Parties */}
      {!isCashbook ? (
        <View
          style={[
            styles.chartCard,
            { backgroundColor: theme.surface },
          ]}>
          <View style={styles.headerRow}>
            <View style={styles.headerTextCol}>
              <Text style={[styles.chartTitle, { color: theme.text }]}>
                {t('mostActiveParties')}
              </Text>
              <Text style={[styles.chartSub, { color: theme.textSecondary }]}>
                {t('mostActivePartiesSub')}
              </Text>
            </View>

            <View style={styles.toggleRow}>
              {(
                [
                  { key: 'count', label: t('byEntries') },
                  { key: 'amount', label: t('byAmount') },
                ] as const
              ).map((tab) => {
                const active = partyMetric === tab.key;
                return (
                  <Pressable
                    key={tab.key}
                    onPress={() => setPartyMetric(tab.key)}
                    style={[
                      styles.toggleChip,
                      {
                        backgroundColor: active
                          ? theme.primaryLight
                          : theme.background,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.toggleChipText,
                        { color: active ? theme.primary : theme.textSecondary },
                      ]}>
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {frequentPartySlices.length === 0 ? (
            <View
              style={[
                styles.emptyBox,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {t('noFrequentPartiesYet')}
              </Text>
            </View>
          ) : (
            <PieChart
              slices={frequentPartySlices}
              centerTitle={
                partyMetric === 'count'
                  ? t('totalEntriesCenter')
                  : t('totalVolumeCenter')
              }
              centerValue={
                partyMetric === 'count' ? `${totalPartyTxCount}` : undefined
              }
              valueFormatter={
                partyMetric === 'count'
                  ? (val) => `${val}`
                  : formatCurrency
              }
            />
          )}
        </View>
      ) : null}

      {/* Payment Method Distribution Chart */}
      <View
        style={[
          styles.chartCard,
          { backgroundColor: theme.surface },
        ]}>
        <View style={styles.headerRow}>
          <View style={styles.headerTextCol}>
            <Text style={[styles.chartTitle, { color: theme.text }]}>
              {isCashbook
                ? t('cashbookPaymentMethods')
                : t('partiesPaymentMethods')}
            </Text>
            <Text style={[styles.chartSub, { color: theme.textSecondary }]}>
              {t('totalPrefix', { amount: formatCurrency(methodGrandTotal) })}
            </Text>
          </View>
          <View style={styles.toggleRow}>
            {(
              isCashbook
                ? ([
                    { key: 'received', label: t('cashInLabel') },
                    { key: 'paid', label: t('cashOutLabel') },
                  ] as const)
                : ([
                    { key: 'received', label: t('receivedLabel') },
                    { key: 'paid', label: t('paidLabel') },
                    { key: 'creditGiven', label: t('creditGivenLabel') },
                  ] as const)
            ).map((mode) => {
              const active = methodMode === mode.key;
              return (
                <Pressable
                  key={mode.key}
                  onPress={() => setMethodMode(mode.key)}
                  style={[
                    styles.toggleChip,
                    {
                      backgroundColor: active
                        ? theme.primaryLight
                        : theme.backgroundElement,
                    },
                  ]}>
                  <Text
                    style={[
                      styles.toggleChipText,
                      { color: active ? theme.primary : theme.textSecondary },
                    ]}>
                    {mode.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View
          style={[
            styles.stackedBar,
            { backgroundColor: theme.backgroundElement },
          ]}>
          {methodGrandTotal > 0 ? (
            PAYMENT_METHODS.map((method) => {
              const amount = activeMethodTotals?.[method.key] ?? 0;
              if (amount <= 0) return null;
              return (
                <View
                  key={method.key}
                  style={{
                    flex: amount,
                    height: '100%',
                    backgroundColor: METHOD_COLORS[method.key],
                  }}
                />
              );
            })
          ) : (
            <View style={{ flex: 1, backgroundColor: theme.border }} />
          )}
        </View>

        <View style={styles.horizList}>
          {PAYMENT_METHODS.map((method) => {
            const amount = activeMethodTotals?.[method.key] ?? 0;
            const pct =
              methodGrandTotal > 0
                ? Math.round((amount / methodGrandTotal) * 100)
                : 0;
            const color = METHOD_COLORS[method.key];

            return (
              <View key={method.key} style={styles.horizRow}>
                <View style={styles.horizHeader}>
                  <View style={styles.methodLabelRow}>
                    <View style={[styles.dot, { backgroundColor: color }]} />
                    <Text style={[styles.horizLabel, { color: theme.text }]}>
                      {formatPaymentMethod(method.key, language)}
                    </Text>
                  </View>
                  <View style={styles.methodValRow}>
                    <Text style={[styles.horizValue, { color: theme.text }]}>
                      {formatCurrency(amount)}
                    </Text>
                    <View
                      style={[
                        styles.pctPill,
                        { backgroundColor: theme.backgroundElement },
                      ]}>
                      <Text
                        style={[styles.pctText, { color: theme.textSecondary }]}>
                        {pct}%
                      </Text>
                    </View>
                  </View>
                </View>
                <View
                  style={[
                    styles.track,
                    { backgroundColor: theme.backgroundElement },
                  ]}>
                  <View
                    style={[
                      styles.fill,
                      {
                        width: `${Math.max(pct, amount > 0 ? 3 : 0)}%`,
                        backgroundColor: color,
                      },
                    ]}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    gap: Spacing.three,
  },
  chartCard: {
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 10,
  },
  headerTextCol: {
    flex: 1,
    minWidth: 0,
  },
  chartTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  chartSub: {
    fontSize: 12,
    marginTop: 2,
  },
  pieControlsRow: {
    gap: 10,
  },
  subChip: {
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  subChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  monthPillsScroll: {
    gap: 8,
  },
  monthPill: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
  },
  monthPillText: {
    fontSize: 12,
    fontWeight: '600',
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendText: {
    fontSize: 11,
    fontWeight: '600',
  },
  emptyBox: {
    borderRadius: Radius.md,
    padding: Spacing.three,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 13,
    textAlign: 'center',
  },
  plotOuter: {
    flexDirection: 'row',
    alignItems: 'stretch',
    gap: 8,
  },
  yAxisCol: {
    width: 44,
    height: PLOT_HEIGHT + VALUE_HEADROOM,
    paddingTop: VALUE_HEADROOM - 6,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingRight: 4,
  },
  yTickLabel: {
    fontSize: 10,
    fontWeight: '600',
  },
  plotArea: {
    flex: 1,
    minHeight: PLOT_HEIGHT + VALUE_HEADROOM + 34,
    position: 'relative',
  },
  barsScrollContent: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'flex-start',
    gap: 4,
    paddingLeft: 4,
    paddingRight: 4,
  },
  barMetricChips: {
    gap: 8,
  },
  monthCol: {
    alignItems: 'center',
    paddingHorizontal: 2,
    paddingTop: 0,
    paddingBottom: 4,
    gap: 6,
  },
  barGroup: {
    height: PLOT_HEIGHT + VALUE_HEADROOM,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 2,
  },
  barColWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    height: PLOT_HEIGHT + VALUE_HEADROOM,
    minWidth: 22,
    gap: 3,
  },
  barValueTag: {
    fontSize: 9,
    fontWeight: '700',
  },
  activeMonthDot: {
    width: 22,
    height: 3,
    borderRadius: 2,
    marginTop: -2,
  },
  bar: {
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  monthLabel: {
    fontSize: 11,
  },
  monthDetailCard: {
    borderRadius: Radius.md,
    padding: 12,
    gap: 10,
  },
  monthDetailTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  detailMonthTitle: {
    fontSize: 13,
    fontWeight: '700',
  },
  netChipText: {
    fontSize: 13,
    fontWeight: '700',
  },
  detailGrid: {
    flexDirection: 'row',
    gap: 8,
  },
  detailCell: {
    flex: 1,
    gap: 2,
  },
  detailCellLabel: {
    fontSize: 11,
    fontWeight: '500',
  },
  detailCellVal: {
    fontSize: 14,
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    gap: 6,
  },
  toggleChip: {
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 6,
  },
  toggleChipText: {
    fontSize: 12,
    fontWeight: '600',
  },
  stackedBar: {
    height: 12,
    borderRadius: Radius.full,
    overflow: 'hidden',
    flexDirection: 'row',
    gap: 2,
  },
  horizList: {
    gap: 12,
  },
  horizRow: {
    gap: 5,
  },
  horizHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  methodLabelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  horizLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  methodValRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  horizValue: {
    fontSize: 13,
    fontWeight: '700',
  },
  pctPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  pctText: {
    fontSize: 11,
    fontWeight: '700',
  },
  track: {
    height: 8,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
});
