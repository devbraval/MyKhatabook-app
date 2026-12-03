import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, G, Path } from 'react-native-svg';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatCurrency } from '@/utils/format';

export interface PieSlice {
  key: string;
  label: string;
  value: number;
  color: string;
}

interface PieChartProps {
  slices: PieSlice[];
  size?: number;
  donut?: boolean;
  centerTitle?: string;
  centerValue?: string;
  valueFormatter?: (value: number) => string;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeArcWedge(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArcFlag = endAngle - startAngle <= 180 ? '0' : '1';
  return [
    `M ${cx} ${cy}`,
    `L ${start.x} ${start.y}`,
    `A ${r} ${r} 0 ${largeArcFlag} 0 ${end.x} ${end.y}`,
    'Z',
  ].join(' ');
}

export function PieChart({
  slices,
  size = 184,
  donut = true,
  centerTitle,
  centerValue,
  valueFormatter = formatCurrency,
}: PieChartProps) {
  const theme = useTheme();
  const nonZero = slices.filter((s) => s.value > 0);
  const total = nonZero.reduce((sum, s) => sum + s.value, 0);

  const cx = size / 2;
  const cy = size / 2;
  const radius = size / 2 - 4;
  const innerRadius = donut ? radius * 0.54 : 0;

  let currentAngle = 0;
  const arcs = nonZero.map((slice) => {
    const sweep = (slice.value / total) * 360;
    const startAngle = currentAngle;
    const endAngle = currentAngle + sweep;
    currentAngle = endAngle;
    return {
      ...slice,
      startAngle,
      endAngle,
      pct: Math.round((slice.value / total) * 100),
    };
  });

  return (
    <View style={styles.container}>
      <View style={[styles.svgWrap, { width: size, height: size }]}>
        <Svg width={size} height={size}>
          <G>
            {total <= 0 ? (
              <Circle cx={cx} cy={cy} r={radius} fill={theme.border} />
            ) : nonZero.length === 1 ? (
              <Circle cx={cx} cy={cy} r={radius} fill={nonZero[0].color} />
            ) : (
              arcs.map((arc) => (
                <Path
                  key={arc.key}
                  d={describeArcWedge(
                    cx,
                    cy,
                    radius,
                    arc.startAngle,
                    arc.endAngle
                  )}
                  fill={arc.color}
                />
              ))
            )}

            {donut ? (
              <Circle cx={cx} cy={cy} r={innerRadius} fill={theme.surface} />
            ) : null}
          </G>
        </Svg>

        {donut ? (
          <View pointerEvents="none" style={styles.centerOverlay}>
            {centerTitle ? (
              <Text
                style={[styles.centerTitle, { color: theme.textSecondary }]}
                numberOfLines={1}>
                {centerTitle}
              </Text>
            ) : null}
            <Text
              style={[styles.centerValue, { color: theme.text }]}
              numberOfLines={1}>
              {centerValue ?? valueFormatter(total)}
            </Text>
          </View>
        ) : null}
      </View>

      <View style={styles.legendList}>
        {slices.map((slice) => {
          const pct = total > 0 ? Math.round((slice.value / total) * 100) : 0;
          return (
            <View
              key={slice.key}
              style={[
                styles.legendRow,
                { backgroundColor: theme.backgroundElement },
              ]}>
              <View style={styles.legendLeft}>
                <View style={[styles.dot, { backgroundColor: slice.color }]} />
                <Text
                  style={[styles.legendLabel, { color: theme.text }]}
                  numberOfLines={1}>
                  {slice.label}
                </Text>
              </View>
              <View style={styles.legendRight}>
                <Text style={[styles.legendAmount, { color: theme.text }]}>
                  {valueFormatter(slice.value)}
                </Text>
                <View
                  style={[styles.pctBadge, { backgroundColor: theme.surface }]}>
                  <Text style={[styles.pctText, { color: theme.textSecondary }]}>
                    {pct}%
                  </Text>
                </View>
              </View>
            </View>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
  },
  svgWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  centerOverlay: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 14,
  },
  centerTitle: {
    fontSize: 10,
    fontWeight: '600',
  },
  centerValue: {
    fontSize: 14,
    fontWeight: '800',
    marginTop: 1,
  },
  legendList: {
    flex: 1,
    minWidth: 190,
    gap: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 8,
    gap: 8,
  },
  legendLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  legendLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  legendRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendAmount: {
    fontSize: 13,
    fontWeight: '700',
  },
  pctBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: Radius.sm,
  },
  pctText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
