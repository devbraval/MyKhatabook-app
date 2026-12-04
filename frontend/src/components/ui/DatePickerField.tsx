import React, { useMemo, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { Radius, Spacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';
import { formatShortDate } from '@/utils/format';

interface DatePickerFieldProps {
  label?: string;
  valueIso: string;
  onChangeIso: (iso: string) => void;
}

function toNoonLocalIso(year: number, monthIndex: number, day: number): string {
  return new Date(year, monthIndex, day, 12, 0, 0, 0).toISOString();
}

function getLocalDayKey(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    const now = new Date();
    return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`;
  }
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
}

function offsetDaysNoonIso(daysBack: number): string {
  const now = new Date();
  return toNoonLocalIso(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() - daysBack
  );
}

export function DatePickerField({
  label,
  valueIso,
  onChangeIso,
}: DatePickerFieldProps) {
  const theme = useTheme();
  const { language, t, dict } = useLanguage();
  const resolvedLabel = label ?? t('entryDate');
  const parsedValue = useMemo(() => {
    const d = new Date(valueIso);
    return Number.isNaN(d.getTime()) ? new Date() : d;
  }, [valueIso]);

  const [modalVisible, setModalVisible] = useState(false);
  const [viewYear, setViewYear] = useState(parsedValue.getFullYear());
  const [viewMonth, setViewMonth] = useState(parsedValue.getMonth());

  const todayIso = useMemo(() => offsetDaysNoonIso(0), []);
  const yesterdayIso = useMemo(() => offsetDaysNoonIso(1), []);
  const selectedKey = getLocalDayKey(parsedValue.toISOString());
  const todayKey = getLocalDayKey(todayIso);
  const yesterdayKey = getLocalDayKey(yesterdayIso);

  const openCalendar = () => {
    setViewYear(parsedValue.getFullYear());
    setViewMonth(parsedValue.getMonth());
    setModalVisible(true);
  };

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const calendarCells = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) cells.push(d);
    while (cells.length % 7 !== 0) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const handleSelectDay = (day: number) => {
    const now = new Date();
    const isToday =
      viewYear === now.getFullYear() &&
      viewMonth === now.getMonth() &&
      day === now.getDate();

    onChangeIso(
      isToday ? now.toISOString() : toNoonLocalIso(viewYear, viewMonth, day)
    );
    setModalVisible(false);
  };

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: theme.text }]}>{resolvedLabel}</Text>

      <View style={styles.row}>
        <Pressable
          onPress={() => onChangeIso(new Date().toISOString())}
          style={[
            styles.quickChip,
            {
              backgroundColor:
                selectedKey === todayKey ? theme.primaryLight : theme.background,
              borderColor:
                selectedKey === todayKey ? theme.primary : theme.border,
            },
          ]}>
          <Text
            style={[
              styles.quickChipText,
              {
                color:
                  selectedKey === todayKey ? theme.primary : theme.textSecondary,
              },
            ]}>
            {t('today')}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => onChangeIso(yesterdayIso)}
          style={[
            styles.quickChip,
            {
              backgroundColor:
                selectedKey === yesterdayKey
                  ? theme.primaryLight
                  : theme.background,
              borderColor:
                selectedKey === yesterdayKey ? theme.primary : theme.border,
            },
          ]}>
          <Text
            style={[
              styles.quickChipText,
              {
                color:
                  selectedKey === yesterdayKey
                    ? theme.primary
                    : theme.textSecondary,
              },
            ]}>
            {t('yesterday')}
          </Text>
        </Pressable>

        <Pressable
          onPress={openCalendar}
          style={({ pressed }) => [
            styles.dateBtn,
            {
              backgroundColor: theme.surface,
              borderColor:
                selectedKey !== todayKey && selectedKey !== yesterdayKey
                  ? theme.primary
                  : theme.border,
              opacity: pressed ? 0.8 : 1,
            },
          ]}>
          <AppIcon name="calendar" size={16} color={theme.primary} />
          <Text
            style={[styles.dateBtnText, { color: theme.text }]}
            numberOfLines={1}>
            {formatShortDate(parsedValue.toISOString(), language)}
          </Text>
          <AppIcon name="chevronRight" size={15} color={theme.textSecondary} />
        </Pressable>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}>
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => setModalVisible(false)}>
          <Pressable
            style={[
              styles.modalCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={() => {}}>
            <View style={styles.calHeader}>
              <Pressable
                onPress={() => shiftMonth(-1)}
                hitSlop={10}
                style={[
                  styles.navBtn,
                  { backgroundColor: theme.backgroundElement },
                ]}>
                <AppIcon name="back" size={18} color={theme.text} />
              </Pressable>

              <Text style={[styles.calTitle, { color: theme.text }]}>
                {dict.monthsFull[viewMonth]} {viewYear}
              </Text>

              <Pressable
                onPress={() => shiftMonth(1)}
                hitSlop={10}
                style={[
                  styles.navBtn,
                  { backgroundColor: theme.backgroundElement },
                ]}>
                <AppIcon name="chevronRight" size={18} color={theme.text} />
              </Pressable>
            </View>

            <View style={styles.weekRow}>
              {dict.weekdaysShort.map((wd) => (
                <Text
                  key={wd}
                  style={[styles.weekCell, { color: theme.textSecondary }]}>
                  {wd}
                </Text>
              ))}
            </View>

            <View style={styles.daysGrid}>
              {calendarCells.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }

                const cellKey = `${viewYear}-${viewMonth}-${day}`;
                const isSelected = cellKey === selectedKey;
                const isTodayCell = cellKey === todayKey;

                return (
                  <Pressable
                    key={cellKey}
                    onPress={() => handleSelectDay(day)}
                    style={[
                      styles.dayCell,
                      isTodayCell &&
                        !isSelected && {
                          borderWidth: 1,
                          borderColor: theme.primary,
                        },
                      isSelected && { backgroundColor: theme.primary },
                    ]}>
                    <Text
                      style={[
                        styles.dayText,
                        {
                          color: isSelected
                            ? theme.primaryText
                            : isTodayCell
                              ? theme.primary
                              : theme.text,
                          fontWeight: isSelected || isTodayCell ? '700' : '500',
                        },
                      ]}>
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <View style={styles.modalFooter}>
              <Pressable
                onPress={() => {
                  onChangeIso(new Date().toISOString());
                  setModalVisible(false);
                }}
                style={[
                  styles.footerBtn,
                  { backgroundColor: theme.primaryLight },
                ]}>
                <Text style={[styles.footerBtnText, { color: theme.primary }]}>
                  {t('jumpToToday')}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => setModalVisible(false)}
                style={[
                  styles.footerBtn,
                  { backgroundColor: theme.backgroundElement },
                ]}>
                <Text
                  style={[styles.footerBtnText, { color: theme.textSecondary }]}>
                  {t('close')}
                </Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    marginBottom: Spacing.three,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
  },
  quickChip: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  quickChipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  dateBtn: {
    flex: 1,
    minWidth: 125,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 9,
  },
  dateBtnText: {
    flex: 1,
    fontSize: 13,
    fontWeight: '700',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + 4,
  },
  calHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 34,
    height: 34,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  calTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  weekRow: {
    flexDirection: 'row',
  },
  weekCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 12,
    fontWeight: '700',
  },
  daysGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: '14.2857%',
    aspectRatio: 1,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  dayText: {
    fontSize: 14,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  footerBtn: {
    flex: 1,
    borderRadius: Radius.md,
    paddingVertical: 10,
    alignItems: 'center',
  },
  footerBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
