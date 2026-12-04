import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { PieChart, type PieSlice } from '@/components/khatabook/PieChart';
import { Radius, Spacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';

export interface BorderlessBarItem {
  key: string;
  label: string;
  primaryValue: number;
  primaryColor: string;
  secondaryValue?: number;
  secondaryColor?: string;
}

interface BorderlessChartCardProps {
  subtitle: string;
  pieSlices: PieSlice[];
  centerTitle: string;
  centerValue?: string;
  valueFormatter?: (value: number) => string;
  bars: BorderlessBarItem[];
  legendPrimary: string;
  legendSecondary?: string;
  primaryColor: string;
  secondaryColor?: string;
  defaultView?: 'bar' | 'pie';
}

function formatCompactAxis(value: number): string {
  if (value <= 0) return '₹0';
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

export function BorderlessChartCard({
  subtitle,
  pieSlices,
  centerTitle,
  centerValue,
  valueFormatter,
  bars,
  legendPrimary,
  legendSecondary,
  primaryColor,
  secondaryColor,
  defaultView = 'bar',
}: BorderlessChartCardProps) {
  const theme = useTheme();
  const { t } = useLanguage();
  const [chartView, setChartView] = useState<'bar' | 'pie'>(defaultView);

  const maxBarValue = Math.max(
    1,
    ...bars.flatMap((b) => [b.primaryValue, b.secondaryValue ?? 0])
  );

  return (
    <View style={[styles.chartCard, { backgroundColor: theme.surface }]}>
      <View style={styles.chartHeader}>
        <View style={styles.chartTitleCol}>
          <Text style={[styles.chartTitle, { color: theme.text }]}>
            {chartView === 'pie' ? t('pieChart') : t('barChart')}
          </Text>
          <Text
            numberOfLines={1}
            style={[styles.chartSub, { color: theme.textSecondary }]}>
            {subtitle}
          </Text>
        </View>
        <View style={styles.toggleRow}>
          {(['bar', 'pie'] as const).map((view) => {
            const active = chartView === view;
            return (
              <Pressable
                key={view}
                onPress={() => setChartView(view)}
                style={[
                  styles.toggleChip,
                  {
                    backgroundColor: active
                      ? theme.primary
                      : theme.backgroundElement,
                  },
                ]}>
                <Text
                  style={[
                    styles.toggleChipText,
                    { color: active ? theme.primaryText : theme.textSecondary },
                  ]}>
                  {view === 'pie' ? t('pieChart') : t('barChart')}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {chartView === 'pie' ? (
        <PieChart
          slices={pieSlices}
          centerTitle={centerTitle}
          centerValue={centerValue}
          valueFormatter={valueFormatter}
        />
      ) : bars.length === 0 ? (
        <View
          style={[
            styles.emptyChartBox,
            { backgroundColor: theme.backgroundElement },
          ]}>
          <Text style={[styles.emptyChartText, { color: theme.textSecondary }]}>
            {t('noMonthlyEntriesYet')}
          </Text>
        </View>
      ) : (
        <View style={styles.barChartWrap}>
          <View style={styles.legendRow}>
            <View style={styles.legendItem}>
              <View style={[styles.dot, { backgroundColor: primaryColor }]} />
              <Text style={[styles.legendLabel, { color: theme.textSecondary }]}>
                {legendPrimary}
              </Text>
            </View>
            {legendSecondary && secondaryColor ? (
              <View style={styles.legendItem}>
                <View style={[styles.dot, { backgroundColor: secondaryColor }]} />
                <Text style={[styles.legendLabel, { color: theme.textSecondary }]}>
                  {legendSecondary}
                </Text>
              </View>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={bars.length > 5}
            contentContainerStyle={styles.barsScroll}>
            {bars.map((bar) => {
              const h1 =
                bar.primaryValue > 0
                  ? Math.max(8, Math.round((bar.primaryValue / maxBarValue) * 124))
                  : 4;
              const h2 =
                bar.secondaryValue !== undefined
                  ? bar.secondaryValue > 0
                    ? Math.max(
                        8,
                        Math.round((bar.secondaryValue / maxBarValue) * 124)
                      )
                    : 4
                  : null;

              return (
                <View key={bar.key} style={styles.barColumn}>
                  <View style={styles.barPair}>
                    <View style={styles.singleBarWrap}>
                      {bar.primaryValue > 0 ? (
                        <Text
                          numberOfLines={1}
                          style={[styles.barVal, { color: bar.primaryColor }]}>
                          {formatCompactAxis(bar.primaryValue)}
                        </Text>
                      ) : null}
                      <View
                        style={[
                          styles.barRect,
                          {
                            height: h1,
                            width: h2 === null ? 24 : 15,
                            backgroundColor:
                              bar.primaryValue > 0
                                ? bar.primaryColor
                                : theme.backgroundElement,
                          },
                        ]}
                      />
                    </View>

                    {h2 !== null && bar.secondaryColor ? (
                      <View style={styles.singleBarWrap}>
                        {(bar.secondaryValue ?? 0) > 0 ? (
                          <Text
                            numberOfLines={1}
                            style={[styles.barVal, { color: bar.secondaryColor }]}>
                            {formatCompactAxis(bar.secondaryValue ?? 0)}
                          </Text>
                        ) : null}
                        <View
                          style={[
                            styles.barRect,
                            {
                              height: h2,
                              width: 15,
                              backgroundColor:
                                (bar.secondaryValue ?? 0) > 0
                                  ? bar.secondaryColor
                                  : theme.backgroundElement,
                            },
                          ]}
                        />
                      </View>
                    ) : null}
                  </View>
                  <Text
                    numberOfLines={1}
                    style={[styles.barLabel, { color: theme.textSecondary }]}>
                    {bar.label}
                  </Text>
                </View>
              );
            })}
          </ScrollView>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  chartCard: {
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + 4,
  },
  chartHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  chartTitleCol: {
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
    fontWeight: '700',
  },
  emptyChartBox: {
    borderRadius: Radius.md,
    padding: Spacing.three,
    alignItems: 'center',
  },
  emptyChartText: {
    fontSize: 13,
  },
  barChartWrap: {
    gap: 12,
  },
  legendRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 14,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  barsScroll: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 14,
    paddingHorizontal: 4,
    paddingTop: 14,
  },
  barColumn: {
    alignItems: 'center',
    gap: 6,
    minWidth: 46,
  },
  barPair: {
    height: 148,
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
  },
  singleBarWrap: {
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 4,
  },
  barVal: {
    fontSize: 9,
    fontWeight: '700',
  },
  barRect: {
    borderTopLeftRadius: 6,
    borderTopRightRadius: 6,
  },
  barLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
