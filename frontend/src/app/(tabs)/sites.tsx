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

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { sitesRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { Site } from '@/types/khatabook';
import { confirmAction } from '@/utils/confirm';
import { formatCurrency, formatSignedCurrency } from '@/utils/format';

export default function SitesScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useLanguage();
  const { user } = useAuth();
  const {
    sites,
    getSiteEntries,
    getSiteTotal,
    getSiteBreakdown,
    totalSitesAmount,
    isLoading,
    refreshLedger,
  } = useLedger();

  const [query, setQuery] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  const filteredSites = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sites;
    return sites.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.location.toLowerCase().includes(q)
    );
  }, [sites, query]);

  const handleDeleteSite = (site: Site) => {
    if (!user) return;
    setErrorMsg(null);
    confirmAction(
      t('deleteSiteTitle'),
      t('deleteSiteMsg', { name: site.name }),
      async () => {
        try {
          await sitesRepo.removeSite(user.id, site.id);
          await refreshLedger();
        } catch (err) {
          setErrorMsg(err instanceof Error ? err.message : t('errDeleteSite'));
        }
      }
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('sitesTitle')}
        subtitle={t('sitesHeaderSub', {
          count: sites.length,
          total: formatSignedCurrency(totalSitesAmount),
        })}
      />

      <View style={styles.body}>
        <View
          style={[
            styles.searchBox,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <AppIcon name="search" size={18} color={theme.textSecondary} />
          <TextInput
            placeholder={t('searchSitePlaceholder')}
            placeholderTextColor={theme.textSecondary}
            value={query}
            onChangeText={setQuery}
            disableFullscreenUI
            style={[styles.searchInput, { color: theme.text }]}
          />
        </View>

        {errorMsg ? (
          <View
            style={[
              styles.banner,
              { backgroundColor: theme.giveLight, borderColor: theme.give },
            ]}>
            <Text style={[styles.bannerText, { color: theme.give }]}>
              {errorMsg}
            </Text>
          </View>
        ) : null}

        <FlatList
          data={filteredSites}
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
          renderItem={({ item: site }) => {
            const siteEntries = getSiteEntries(site.id);
            const siteTotal = getSiteTotal(site.id);
            const breakdown = getSiteBreakdown(site.id);
            const amountColor =
              siteTotal > 0
                ? theme.get
                : siteTotal < 0
                  ? theme.give
                  : theme.text;
            return (
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/site/[id]',
                    params: { id: site.id },
                  })
                }
                style={({ pressed }) => [
                  styles.siteCard,
                  {
                    backgroundColor: theme.surface,
                    borderColor: theme.border,
                    opacity: pressed ? 0.85 : 1,
                  },
                ]}>
                <View
                  style={[
                    styles.siteIconBox,
                    { backgroundColor: theme.primaryLight },
                  ]}>
                  <AppIcon name="site" size={20} color={theme.primary} />
                </View>

                <View style={styles.siteInfo}>
                  <Text
                    style={[styles.siteName, { color: theme.text }]}
                    numberOfLines={1}>
                    {site.name}
                  </Text>
                  <Text
                    style={[styles.siteMeta, { color: theme.textSecondary }]}
                    numberOfLines={2}>
                    {site.location ? `${site.location} • ` : ''}
                    {siteEntries.length}{' '}
                    {siteEntries.length === 1
                      ? t('billSingular')
                      : t('billPlural')}
                    {siteEntries.length > 0
                      ? ` • ${t('gettingCol')} ${formatCurrency(breakdown.getting)} • ${t('givingCol')} ${formatCurrency(breakdown.giving)}`
                      : ''}
                  </Text>
                </View>

                <View style={styles.siteRight}>
                  <Text
                    numberOfLines={1}
                    adjustsFontSizeToFit
                    minimumFontScale={0.75}
                    style={[styles.siteAmount, { color: amountColor }]}>
                    {formatSignedCurrency(siteTotal)}
                  </Text>
                  <View style={styles.siteActions}>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        router.push({
                          pathname: '/site/add',
                          params: { siteId: site.id },
                        });
                      }}
                      hitSlop={8}
                      style={styles.iconBtn}>
                      <AppIcon name="edit" size={16} color={theme.primary} />
                    </Pressable>
                    <Pressable
                      onPress={(e) => {
                        e.stopPropagation();
                        handleDeleteSite(site);
                      }}
                      hitSlop={8}
                      style={styles.iconBtn}>
                      <AppIcon
                        name="delete"
                        size={16}
                        color={theme.textSecondary}
                      />
                    </Pressable>
                  </View>
                </View>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {t('noSitesYet')}
              </Text>
              <Text style={[styles.emptySub, { color: theme.textSecondary }]}>
                {t('noSitesCreatedSub')}
              </Text>
            </View>
          }
        />
      </View>

      <View style={styles.fabContainer} pointerEvents="box-none">
        <Pressable
          onPress={() => router.push('/site/add')}
          style={({ pressed }) => [
            styles.addBottomBtn,
            {
              backgroundColor: theme.primary,
              opacity: pressed ? 0.88 : 1,
            },
          ]}>
          <AppIcon name="add" size={20} color={theme.primaryText} />
          <Text style={[styles.addBottomBtnText, { color: theme.primaryText }]}>
            {t('addNewSite')}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  body: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.three,
    gap: Spacing.two + 4,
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
  banner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  bannerText: {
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
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  siteCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: 12,
  },
  siteIconBox: {
    width: 42,
    height: 42,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  siteInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  siteName: {
    fontSize: 15,
    fontWeight: '700',
  },
  siteMeta: {
    fontSize: 12,
  },
  siteRight: {
    flexShrink: 0,
    maxWidth: '42%',
    alignItems: 'flex-end',
    gap: 4,
  },
  siteAmount: {
    fontSize: 15,
    fontWeight: '800',
  },
  siteActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  iconBtn: {
    padding: 3,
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
});
