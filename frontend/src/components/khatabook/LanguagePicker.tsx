import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { Radius, Spacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';
import { AppLanguage, LANGUAGE_OPTIONS } from '@/i18n/translations';

interface LanguagePickerProps {
  compact?: boolean;
  onSelected?: (lang: AppLanguage) => void;
}

export function LanguagePicker({
  compact = false,
  onSelected,
}: LanguagePickerProps) {
  const theme = useTheme();
  const { language, setLanguage, t } = useLanguage();

  const handleSelect = (code: AppLanguage) => {
    void setLanguage(code);
    onSelected?.(code);
  };

  if (compact) {
    return (
      <View style={styles.compactRow}>
        <AppIcon name="language" size={16} color={theme.textSecondary} />
        <View style={styles.compactChips}>
          {LANGUAGE_OPTIONS.map((opt) => {
            const active = language === opt.code;
            return (
              <Pressable
                key={opt.code}
                onPress={() => handleSelect(opt.code)}
                accessibilityRole="button"
                accessibilityLabel={opt.nativeLabel}
                style={({ pressed }) => [
                  styles.compactChip,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                    opacity: pressed ? 0.8 : 1,
                  },
                ]}>
                <Text
                  style={[
                    styles.compactChipText,
                    { color: active ? theme.primaryText : theme.text },
                  ]}>
                  {opt.nativeLabel}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
    );
  }

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <View style={styles.header}>
        <View style={[styles.iconBox, { backgroundColor: theme.primaryLight }]}>
          <AppIcon name="language" size={20} color={theme.primary} />
        </View>
        <View style={styles.headerText}>
          <Text style={[styles.title, { color: theme.text }]}>
            {t('selectLanguage')}
          </Text>
          <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
            {t('chooseLanguageSub')}
          </Text>
        </View>
      </View>

      <View style={styles.optionsRow}>
        {LANGUAGE_OPTIONS.map((opt) => {
          const active = language === opt.code;
          return (
            <Pressable
              key={opt.code}
              onPress={() => handleSelect(opt.code)}
              accessibilityRole="button"
              accessibilityLabel={opt.nativeLabel}
              style={({ pressed }) => [
                styles.optionCard,
                {
                  backgroundColor: active
                    ? theme.primaryLight
                    : theme.backgroundElement,
                  borderColor: active ? theme.primary : theme.border,
                  opacity: pressed ? 0.85 : 1,
                },
              ]}>
              <View
                style={[
                  styles.badge,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                  },
                ]}>
                <Text
                  style={[
                    styles.badgeText,
                    { color: active ? theme.primaryText : theme.textSecondary },
                  ]}>
                  {opt.badge}
                </Text>
              </View>
              <Text
                style={[
                  styles.nativeLabel,
                  { color: active ? theme.primary : theme.text },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}>
                {opt.nativeLabel}
              </Text>
              <Text
                style={[
                  styles.subLabel,
                  { color: active ? theme.primary : theme.textSecondary },
                ]}
                numberOfLines={1}
                adjustsFontSizeToFit
                minimumFontScale={0.8}>
                {opt.englishLabel}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  compactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    flexWrap: 'wrap',
    gap: 8,
  },
  compactChips: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  compactChip: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
  },
  compactChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    gap: 2,
  },
  title: {
    fontSize: 15,
    fontWeight: '700',
  },
  subtitle: {
    fontSize: 12,
  },
  optionsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  optionCard: {
    flex: 1,
    minWidth: 0,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    paddingVertical: 10,
    paddingHorizontal: 4,
    alignItems: 'center',
    gap: 4,
  },
  badge: {
    width: 30,
    height: 30,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 2,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '800',
  },
  nativeLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  subLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
});
