import { useRouter } from 'expo-router';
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
import { Party } from '@/types/khatabook';

interface CustomerDropdownProps {
  label?: string;
  customers: Party[];
  selectedCustomerId: string;
  onSelect: (customerId: string) => void;
  partyType?: 'customer' | 'supplier';
  allowClear?: boolean;
  error?: string;
}

export function CustomerDropdown({
  label,
  customers,
  selectedCustomerId,
  onSelect,
  partyType = 'customer',
  allowClear = false,
  error,
}: CustomerDropdownProps) {
  const theme = useTheme();
  const { t } = useLanguage();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const { containerRef: modalContainerRef, bottomOverlap, keyboardHeight } =
    useKeyboardOverlap(8, { inModal: true });
  const isSupplier = partyType === 'supplier';
  const resolvedLabel =
    label ?? (isSupplier ? t('selectSupplierLabel') : t('customerLabel'));

  const selectedCustomer = useMemo(
    () => customers.find((c) => c.id === selectedCustomerId),
    [customers, selectedCustomerId]
  );

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.includes(q)
    );
  }, [customers, search]);

  const handleOpen = () => {
    setSearch('');
    setOpen(true);
  };

  return (
    <View style={styles.wrapper}>
      <Text style={[styles.label, { color: theme.text }]}>{resolvedLabel}</Text>

      <Pressable
        onPress={handleOpen}
        style={({ pressed }) => [
          styles.trigger,
          {
            backgroundColor: theme.surface,
            borderColor: error ? theme.give : theme.border,
            opacity: pressed ? 0.85 : 1,
          },
        ]}>
        <View style={styles.triggerTextWrap}>
          {selectedCustomer ? (
            <>
              <Text style={[styles.selectedName, { color: theme.text }]} numberOfLines={1}>
                {selectedCustomer.name}
              </Text>
              <Text style={[styles.selectedPhone, { color: theme.textSecondary }]}>
                +91 {selectedCustomer.phone}
              </Text>
            </>
          ) : (
            <Text style={[styles.placeholder, { color: theme.textSecondary }]}>
              {isSupplier
                ? t('selectSearchSupplier')
                : t('selectSearchCustomer')}
            </Text>
          )}
        </View>
        {allowClear && selectedCustomer ? (
          <Pressable
            onPress={(e) => {
              e.stopPropagation();
              onSelect('');
            }}
            hitSlop={8}>
            <AppIcon name="close" size={18} color={theme.textSecondary} />
          </Pressable>
        ) : (
          <AppIcon name="chevronDown" size={20} color={theme.textSecondary} />
        )}
      </Pressable>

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
                {isSupplier
                  ? t('selectSupplierModalTitle')
                  : t('selectCustomerModalTitle')}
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
                placeholder={
                  isSupplier
                    ? t('searchSupplierModalPlaceholder')
                    : t('searchCustomerModalPlaceholder')
                }
                placeholderTextColor={theme.textSecondary}
                value={search}
                onChangeText={setSearch}
                disableFullscreenUI
                style={[styles.searchInput, { color: theme.text }]}
                autoFocus
              />
            </View>

            <FlatList
              data={filteredCustomers}
              keyExtractor={(item) => item.id}
              style={styles.list}
              keyboardShouldPersistTaps="handled"
              renderItem={({ item }) => {
                const active = item.id === selectedCustomerId;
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
                      <Text
                        style={[
                          styles.optionPhone,
                          { color: theme.textSecondary },
                        ]}>
                        +91 {item.phone}
                      </Text>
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
                  <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                    {customers.length === 0
                      ? isSupplier
                        ? t('noSuppliersYet')
                        : t('noCustomersYet')
                      : isSupplier
                        ? t('noMatchingSupplier')
                        : t('noMatchingCustomer')}
                  </Text>
                  <Pressable
                    onPress={() => {
                      setOpen(false);
                      router.push({
                        pathname: '/party/add',
                        params: { type: partyType },
                      });
                    }}
                    style={[
                      styles.addCustBtn,
                      { backgroundColor: theme.primaryLight },
                    ]}>
                    <AppIcon name="add" size={16} color={theme.primary} />
                    <Text style={[styles.addCustText, { color: theme.primary }]}>
                      {isSupplier ? t('addNewSupplier') : t('addNewCustomer')}
                    </Text>
                  </Pressable>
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
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 14,
    minHeight: 48,
    paddingVertical: 8,
    gap: 10,
  },
  triggerTextWrap: {
    flex: 1,
    gap: 1,
  },
  selectedName: {
    fontSize: 15,
    fontWeight: '600',
  },
  selectedPhone: {
    fontSize: 12,
  },
  placeholder: {
    fontSize: 15,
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
  optionPhone: {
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
  addCustBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  addCustText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
