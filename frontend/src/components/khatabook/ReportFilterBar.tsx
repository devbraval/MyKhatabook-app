import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { SiteDropdown } from '@/components/khatabook/SiteDropdown';
import { Radius, Spacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';
import { Party, ReportFilterSpec, ReportScope, Site } from '@/types/khatabook';

interface ReportFilterBarProps {
  value: ReportFilterSpec;
  onChange: (next: ReportFilterSpec) => void;
  customers?: Party[];
  suppliers?: Party[];
  sites: Site[];
}

export function ReportFilterBar({
  value,
  onChange,
  sites,
}: ReportFilterBarProps) {
  const theme = useTheme();
  const { t } = useLanguage();

  const scopeOptions: { key: ReportScope; label: string }[] = [
    { key: 'all_customers', label: t('scopeAllCustomers') },
    { key: 'all_suppliers', label: t('scopeAllSuppliers') },
    { key: 'site', label: t('scopeSiteWise') },
  ];

  const handleSelectScope = (scope: ReportScope) => {
    if (scope === 'site') {
      onChange({
        scope,
        siteId:
          value.siteId && sites.some((s) => s.id === value.siteId)
            ? value.siteId
            : (sites[0]?.id ?? ''),
      });
      return;
    }
    onChange({ scope });
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.surface, borderColor: theme.border },
      ]}>
      <Text style={[styles.title, { color: theme.text }]}>
        {t('reportFilterLabel')}
      </Text>

      <View style={styles.chipsRow}>
        {scopeOptions.map((opt) => {
          const active = value.scope === opt.key;
          return (
            <Pressable
              key={opt.key}
              onPress={() => handleSelectScope(opt.key)}
              style={[
                styles.chip,
                {
                  backgroundColor: active
                    ? theme.primary
                    : theme.backgroundElement,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}>
              <Text
                style={[
                  styles.chipText,
                  { color: active ? theme.primaryText : theme.text },
                ]}
                numberOfLines={1}>
                {opt.label}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {value.scope === 'site' ? (
        <View style={styles.pickerWrap}>
          <SiteDropdown
            label={t('sitesDropdownLabel')}
            sites={sites}
            selectedSiteId={value.siteId ?? ''}
            onSelect={(siteId) => onChange({ scope: 'site', siteId })}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: 10,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexGrow: 1,
    flexShrink: 1,
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  pickerWrap: {
    marginTop: 4,
    marginBottom: 0,
  },
});
