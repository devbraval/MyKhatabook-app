import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Modal,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { AppIcon } from '@/components/ui/AppIcon';
import { useKeyboardOverlap } from '@/components/ui/KeyboardShiftScrollView';
import { Radius, Spacing } from '@/constants/theme';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';
import { Site } from '@/types/khatabook';

interface SiteDropdownProps {
  label?: string;
  sites: Site[];
  selectedSiteId: string;
  onSelect: (siteId: string) => void;
  onPressAdd?: () => void;
  allowClear?: boolean;
  onClear?: () => void;
  placeholder?: string;
  error?: string;
}

export function SiteDropdown({
  label,
  sites,
  selectedSiteId,
  onSelect,
  onPressAdd,
  allowClear = false,
  onClear,
  placeholder,
  error,
}: SiteDropdownProps) {
  const theme = useTheme();
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const { containerRef: modalContainerRef, bottomOverlap, keyboardHeight } =
    useKeyboardOverlap(8, { inModal: true });
  const resolvedLabel = label ?? t('sitesDropdownLabel');

  const selectedSite = useMemo(
    () => sites.find((s) => s.id === selectedSiteId),
    [sites, selectedSiteId]
  );

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sites;
    return sites.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q)
    );
  }, [sites, search]);

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: theme.text }]}>{resolvedLabel}</Text>

      <View style={styles.row}>
        <Pressable
          onPress={() => {
            setSearch('');
            setOpen(true);
          }}
          style={({ pressed }) => [
            styles.trigger,
            {
              backgroundColor: theme.surface,
              borderColor: error ? theme.give : theme.border,
              opacity: pressed ? 0.85 : 1,
            },
          ]}>
          <View style={styles.triggerLeft}>
            <AppIcon name="site" size={18} color={theme.primary} />
            <View style={styles.triggerTextWrap}>
              {selectedSite ? (
                <>
                  <Text
                    style={[styles.selectedName, { color: theme.text }]}
                    numberOfLines={1}>
                    {selectedSite.name}
                  </Text>
                  {selectedSite.location ? (
                    <Text
                      style={[
                        styles.selectedSub,
                        { color: theme.textSecondary },
                      ]}
                      numberOfLines={1}>
                      {selectedSite.location}
                    </Text>
                  ) : null}
                </>
              ) : (
                <Text
                  style={[styles.placeholder, { color: theme.textSecondary }]}>
                  {placeholder ??
                    (sites.length === 0
                      ? t('tapPlusAddFirstSite')
                      : t('selectSearchSite'))}
                </Text>
              )}
            </View>
          </View>
          {allowClear && selectedSite ? (
            <Pressable
              onPress={(e) => {
                e.stopPropagation();
                onClear?.();
                onSelect('');
              }}
              hitSlop={8}>
              <AppIcon name="close" size={18} color={theme.textSecondary} />
            </Pressable>
          ) : (
            <AppIcon name="chevronDown" size={20} color={theme.textSecondary} />
          )}
        </Pressable>

        {onPressAdd ? (
          <Pressable
            onPress={onPressAdd}
            accessibilityLabel="Add site"
            style={({ pressed }) => [
              styles.addBtn,
              {
                backgroundColor: theme.primary,
                opacity: pressed ? 0.85 : 1,
              },
            ]}>
            <AppIcon name="add" size={22} color={theme.primaryText} />
          </Pressable>
        ) : null}
      </View>

      {error ? (
        <Text style={[styles.errorText, { color: theme.give }]}>{error}</Text>
      ) : null}

      <Modal
        visible={open}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setOpen(false)}>
        <View
          ref={modalContainerRef}
          style={[styles.backdrop, { paddingBottom: Math.max(Spacing.three, bottomOverlap) }]}>
          <Pressable style={styles.dismissLayer} onPress={() => setOpen(false)}>
            <Pressable
              style={[
                styles.modalCard,
                {
                  backgroundColor: theme.surface,
                  borderColor: theme.border,
                  maxHeight: keyboardHeight > 0 ? '92%' : '80%',
                },
              ]}
              onPress={() => {}}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.text }]}>
                {t('selectSiteModalTitle')}
              </Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={10}>
                <AppIcon name="close" size={20} color={theme.textSecondary} />
              </Pressable>
            </View>

            <View
              style={[
                styles.searchBox,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.border,
                },
              ]}>
              <AppIcon name="search" size={18} color={theme.textSecondary} />
              <TextInput
                placeholder={t('searchSitePlaceholder')}
                placeholderTextColor={theme.textSecondary}
                value={search}
                onChangeText={setSearch}
                disableFullscreenUI
                style={[styles.searchInput, { color: theme.text }]}
                autoFocus
              />
            </View>

            <FlatList
              data={filteredSites}
              keyExtractor={(item) => item.id}
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const active = item.id === selectedSiteId;
                return (
                  <Pressable
                    onPress={() => {
                      onSelect(item.id);
                      setOpen(false);
                    }}
                    style={[
                      styles.optionRow,
                      {
                        backgroundColor: active
                          ? theme.primaryLight
                          : 'transparent',
                        borderBottomColor: theme.border,
                      },
                    ]}>
                    <View style={styles.optionLeft}>
                      <Text
                        style={[
                          styles.optionName,
                          { color: active ? theme.primary : theme.text },
                        ]}>
                        {item.name}
                      </Text>
                      {item.location ? (
                        <Text
                          style={[
                            styles.optionSub,
                            { color: theme.textSecondary },
                          ]}>
                          {item.location}
                        </Text>
                      ) : null}
                    </View>
                    {active ? (
                      <Text style={[styles.activeTag, { color: theme.primary }]}>
                        {t('selected')}
                      </Text>
                    ) : null}
                  </Pressable>
                );
              }}
              ListEmptyComponent={
                <View style={styles.emptyBox}>
                  <Text
                    style={[styles.emptyText, { color: theme.textSecondary }]}>
                    {sites.length === 0
                      ? t('noSitesYet')
                      : t('noMatchingSite')}
                  </Text>
                  {onPressAdd ? (
                    <Pressable
                      onPress={() => {
                        setOpen(false);
                        onPressAdd();
                      }}
                      style={[
                        styles.addSiteInlineBtn,
                        { backgroundColor: theme.primaryLight },
                      ]}>
                      <AppIcon name="add" size={16} color={theme.primary} />
                      <Text
                        style={[
                          styles.addSiteInlineText,
                          { color: theme.primary },
                        ]}>
                        {t('addNewSite')}
                      </Text>
                    </Pressable>
                  ) : null}
                </View>
              }
            />
            </Pressable>
          </Pressable>
        </View>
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
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  trigger: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    minHeight: 48,
    paddingVertical: 8,
    gap: 8,
  },
  triggerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  triggerTextWrap: {
    flex: 1,
    gap: 1,
  },
  selectedName: {
    fontSize: 15,
    fontWeight: '600',
  },
  selectedSub: {
    fontSize: 12,
  },
  placeholder: {
    fontSize: 14,
  },
  addBtn: {
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorText: {
    fontSize: 12,
    marginTop: 4,
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  dismissLayer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '80%',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + 4,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  modalTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    minHeight: 42,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    paddingVertical: 6,
  },
  list: {
    maxHeight: 320,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingVertical: 11,
    borderBottomWidth: 1,
    borderRadius: Radius.sm,
  },
  optionLeft: {
    flex: 1,
    gap: 2,
  },
  optionName: {
    fontSize: 15,
    fontWeight: '600',
  },
  optionSub: {
    fontSize: 12,
  },
  activeTag: {
    fontSize: 12,
    fontWeight: '700',
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: Spacing.three,
    gap: 10,
  },
  emptyText: {
    fontSize: 13,
  },
  addSiteInlineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  addSiteInlineText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
