import {
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { PartyCard } from '@/components/khatabook/PartyCard';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { SummaryCard } from '@/components/khatabook/SummaryCard';
import { AppIcon } from '@/components/ui/AppIcon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { seedDemoDataForUser } from '@/db/seedDemoData';
import { useTheme } from '@/hooks/use-theme';
import { PartyType } from '@/types/khatabook';
import { formatCurrency } from '@/utils/format';

export default function PartiesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ segment?: string }>();
  const { user } = useAuth();
  const { t } = useLanguage();
  const {
    parties,
    customers,
    suppliers,
    sites,
    getPartyBalance,
    totals,
    isLoading,
    refreshLedger,
  } = useLedger();

  const [segment, setSegment] = useState<PartyType>(() =>
    params.segment === 'supplier' ? 'supplier' : 'customer'
  );
  const [query, setQuery] = useState('');
  const [isSeedingDemo, setIsSeedingDemo] = useState(false);

  const handleLoadSampleData = async () => {
    if (!user?.id || isSeedingDemo) return;
    setIsSeedingDemo(true);
    try {
      await seedDemoDataForUser(user.id);
      await refreshLedger();
    } finally {
      setIsSeedingDemo(false);
    }
  };

  useEffect(() => {
    if (params.segment === 'supplier' || params.segment === 'customer') {
      setSegment(params.segment);
    }
  }, [params.segment]);

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  const isSupplierTab = segment === 'supplier';
  const activeList = isSupplierTab ? suppliers : customers;

  const filteredList = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return activeList;
    return activeList.filter(
      (p) => p.name.toLowerCase().includes(q) || p.phone.includes(q)
    );
  }, [activeList, query]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={user?.businessName ?? t('appName')}
        subtitle={t('partiesHeaderSub', {
          customers: customers.length,
          suppliers: suppliers.length,
        })}
      />

      <View style={styles.body}>
        <View
          style={[
            styles.segmentBar,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <Pressable
            onPress={() => {
              setSegment('customer');
              setQuery('');
            }}
            style={[
              styles.segmentBtn,
              !isSupplierTab && { backgroundColor: theme.primary },
            ]}>
            <AppIcon
              name="parties"
              size={16}
              color={!isSupplierTab ? theme.primaryText : theme.textSecondary}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              style={[
                styles.segmentText,
                {
                  color: !isSupplierTab
                    ? theme.primaryText
                    : theme.textSecondary,
                },
              ]}>
              {t('tabCustomers')} ({customers.length})
            </Text>
          </Pressable>

          <Pressable
            onPress={() => {
              setSegment('supplier');
              setQuery('');
            }}
            style={[
              styles.segmentBtn,
              isSupplierTab && { backgroundColor: theme.primary },
            ]}>
            <AppIcon
              name="supplier"
              size={16}
              color={isSupplierTab ? theme.primaryText : theme.textSecondary}
            />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.78}
              style={[
                styles.segmentText,
                {
                  color: isSupplierTab
                    ? theme.primaryText
                    : theme.textSecondary,
                },
              ]}>
              {t('tabSuppliers')} ({suppliers.length})
            </Text>
          </Pressable>
        </View>

        {isSupplierTab ? (
          <>
            <View
              style={[
                styles.supplierBanner,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                  {t('totalPaidToSuppliers')}
                </Text>
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.75}
                  style={[styles.summaryValue, { color: theme.primary }]}>
                  {formatCurrency(totals.totalPaidToSuppliers)}
                </Text>
              </View>
              <View
                style={[styles.countPill, { backgroundColor: theme.primaryLight }]}>
                <AppIcon name="supplier" size={16} color={theme.primary} />
                <Text style={[styles.countPillText, { color: theme.primary }]}>
                  {t('activeCount', { count: suppliers.length })}
                </Text>
              </View>
            </View>

            <View style={styles.supplierActionRow}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: { partyType: 'supplier', type: 'got' },
                  })
                }
                style={({ pressed }) => [
                  styles.supplierActionBtn,
                  {
                    backgroundColor: theme.giveLight,
                    borderColor: theme.give,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}>
                <AppIcon name="arrowDown" size={16} color={theme.give} />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[styles.supplierActionText, { color: theme.give }]}>
                  {t('purchaseBtn')}
                </Text>
              </Pressable>

              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: { partyType: 'supplier', type: 'gave' },
                  })
                }
                style={({ pressed }) => [
                  styles.supplierActionBtn,
                  {
                    backgroundColor: theme.getLight,
                    borderColor: theme.get,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}>
                <AppIcon name="arrowUp" size={16} color={theme.get} />
                <Text
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  style={[styles.supplierActionText, { color: theme.get }]}>
                  {t('paymentBtn')}
                </Text>
              </Pressable>
            </View>
          </>
        ) : (
          <SummaryCard
            leftLabel={t('youWillGet')}
            leftAmount={totals.youWillGet}
            leftTone="get"
            rightLabel={t('youWillGive')}
            rightAmount={totals.youWillGive}
            rightTone="give"
          />
        )}

        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <AppIcon name="search" size={18} color={theme.textSecondary} />
          <TextInput
            placeholder={
              isSupplierTab
                ? t('searchSupplierPlaceholder')
                : t('searchCustomerPlaceholder')
            }
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            disableFullscreenUI
            style={[styles.searchInput, { color: theme.text }]}
          />
        </View>

        <FlatList
          data={filteredList}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshLedger}
              tintColor={theme.primary}
            />
          }
          renderItem={({ item }) => (
            <PartyCard
              party={item}
              balance={getPartyBalance(item.id)}
              onPress={() =>
                router.push({
                  pathname: '/party/[id]',
                  params: { id: item.id },
                })
              }
            />
          )}
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {isLoading
                  ? isSupplierTab
                    ? t('loadingSuppliers')
                    : t('loadingCustomers')
                  : isSupplierTab
                    ? t('noSuppliersFound')
                    : t('noCustomersFound')}
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                {isSupplierTab ? t('tapAddSupplier') : t('tapAddCustomer')}
              </Text>
              {!isLoading && parties.length === 0 && sites.length === 0 ? (
                <Pressable
                  onPress={handleLoadSampleData}
                  disabled={isSeedingDemo}
                  style={({ pressed }) => [
                    styles.seedDemoBtn,
                    {
                      borderColor: theme.primary,
                      backgroundColor: theme.primaryLight,
                      opacity: isSeedingDemo ? 0.5 : pressed ? 0.8 : 1,
                    },
                  ]}>
                  <AppIcon name="chart" size={16} color={theme.primary} />
                  <Text style={[styles.seedDemoText, { color: theme.primary }]}>
                    {isSeedingDemo
                      ? t('loadingSampleData')
                      : t('loadSampleDataTitle')}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          }
        />
      </View>

      <View style={styles.fabContainer} pointerEvents="box-none">
        <Pressable
          onPress={() =>
            router.push({
              pathname: '/party/add',
              params: { type: segment },
            })
          }
          style={({ pressed }) => [
            styles.addBottomBtn,
            {
              backgroundColor: theme.primary,
              opacity: pressed ? 0.88 : 1,
            },
          ]}>
          <AppIcon name="add" size={20} color={theme.primaryText} />
          <Text style={[styles.addBottomBtnText, { color: theme.primaryText }]}>
            {isSupplierTab ? t('addSupplier') : t('addCustomer')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.two + 4,
  },
  segmentBar: {
    flexDirection: 'row',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 5,
    paddingHorizontal: 6,
    paddingVertical: 10,
    borderRadius: Radius.md,
  },
  segmentText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
  supplierBanner: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  summaryLabel: {
    fontSize: 13,
    fontWeight: '500',
  },
  summaryValue: {
    fontSize: 22,
    fontWeight: '800',
    marginTop: 2,
  },
  countPill: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  countPillText: {
    fontSize: 12,
    fontWeight: '700',
  },
  supplierActionRow: {
    flexDirection: 'row',
    gap: 10,
  },
  supplierActionBtn: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 8,
    paddingVertical: 11,
  },
  supplierActionText: {
    flexShrink: 1,
    fontSize: 13,
    fontWeight: '800',
  },
  fabContainer: {
    position: 'absolute',
    left: Spacing.three,
    right: Spacing.three,
    bottom: Spacing.three,
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    alignItems: 'flex-end',
  },
  addBottomBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 13,
    borderRadius: Radius.full,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
    elevation: 6,
  },
  addBottomBtnText: {
    fontSize: 15,
    fontWeight: '700',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    minHeight: 44,
  },
  searchInput: {
    flex: 1,
    fontSize: 15,
    paddingVertical: 8,
  },
  listContent: {
    gap: 10,
    paddingBottom: 92,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.four,
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.two,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySubtitle: {
    fontSize: 13,
    textAlign: 'center',
  },
  seedDemoBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 14,
    paddingVertical: 9,
    marginTop: 8,
  },
  seedDemoText: {
    fontSize: 13,
    fontWeight: '700',
  },
});
