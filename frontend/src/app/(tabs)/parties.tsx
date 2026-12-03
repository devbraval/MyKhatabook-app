import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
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
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';

type FilterMode = 'all' | 'customer' | 'supplier';

const FILTERS: { key: FilterMode; label: string }[] = [
  { key: 'all', label: 'All Parties' },
  { key: 'customer', label: 'Customers' },
  { key: 'supplier', label: 'Suppliers' },
];

export default function PartiesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user } = useAuth();
  const { parties, getPartyBalance, totals, isLoading, refreshLedger } =
    useLedger();

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterMode>('all');

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  const filteredParties = useMemo(() => {
    const q = query.trim().toLowerCase();
    return parties.filter((party) => {
      const matchesFilter = filter === 'all' || party.type === filter;
      const matchesQuery =
        !q || party.name.toLowerCase().includes(q) || party.phone.includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [parties, filter, query]);

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={user?.businessName ?? 'MyKhata'}
        subtitle={`${parties.length} total parties • Offline SQLite`}
      />

      <View style={styles.body}>
        <SummaryCard
          leftLabel="You will get"
          leftAmount={totals.youWillGet}
          leftTone="get"
          rightLabel="You will give"
          rightAmount={totals.youWillGive}
          rightTone="give"
        />

        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <AppIcon name="search" size={18} color={theme.textSecondary} />
          <TextInput
            placeholder="Search customer or supplier..."
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            style={[styles.searchInput, { color: theme.text }]}
          />
        </View>

        <View style={styles.filterRow}>
          {FILTERS.map((item) => {
            const active = filter === item.key;
            return (
              <Pressable
                key={item.key}
                onPress={() => setFilter(item.key)}
                style={[
                  styles.filterChip,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}>
                <Text
                  style={[
                    styles.filterText,
                    { color: active ? theme.primaryText : theme.textSecondary },
                  ]}>
                  {item.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <FlatList
          data={filteredParties}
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
                {isLoading ? 'Loading parties...' : 'No parties found'}
              </Text>
              <Text style={[styles.emptySubtitle, { color: theme.textSecondary }]}>
                Tap Add Party below to record your first customer or supplier.
              </Text>
            </View>
          }
        />
      </View>

      <View style={styles.fabContainer} pointerEvents="box-none">
        <Pressable
          onPress={() => router.push('/party/add')}
          style={({ pressed }) => [
            styles.addBottomBtn,
            {
              backgroundColor: theme.primary,
              opacity: pressed ? 0.88 : 1,
            },
          ]}>
          <AppIcon name="add" size={20} color={theme.primaryText} />
          <Text style={[styles.addBottomBtnText, { color: theme.primaryText }]}>
            Add Party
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
  filterRow: {
    flexDirection: 'row',
    gap: 8,
  },
  filterChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
  filterText: {
    fontSize: 13,
    fontWeight: '600',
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
});
