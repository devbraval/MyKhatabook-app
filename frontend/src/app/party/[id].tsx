import {
  Redirect,
  useFocusEffect,
  useLocalSearchParams,
  useRouter,
} from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  FlatList,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ReportGeneratorModal } from '@/components/khatabook/ReportGeneratorModal';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { TransactionRow } from '@/components/khatabook/TransactionRow';
import { AppIcon } from '@/components/ui/AppIcon';
import { FormInput } from '@/components/ui/FormInput';
import { useKeyboardOverlap } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { partiesRepo, transactionsRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { openOrShareAttachment } from '@/services/fileSharing';
import { Transaction } from '@/types/khatabook';
import { confirmAction } from '@/utils/confirm';
import {
  formatCurrency,
  formatShortDate,
  formatSignedCurrency,
} from '@/utils/format';
import { isPositiveLedgerFlow } from '@/utils/ledgerAnalytics';

export default function PartyDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { language, t } = useLanguage();
  const { containerRef: modalContainerRef, bottomOverlap } =
    useKeyboardOverlap(8, { inModal: true });

  const { user, isAuthenticated } = useAuth();
  const {
    sites,
    siteEntries,
    getPartyById,
    getPartyBalance,
    getPartyTransactions,
    getSiteById,
    isLoading,
    refreshLedger,
  } = useLedger();

  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [menuVisible, setMenuVisible] = useState(false);
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);

  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editError, setEditError] = useState('');
  const [isSavingEdit, setIsSavingEdit] = useState(false);

  const handleGoBack = () => {
    if (router.canGoBack()) {
      router.back();
    } else if (party?.type === 'supplier') {
      router.replace({
        pathname: '/(tabs)/parties',
        params: { segment: 'supplier' },
      });
    } else {
      router.replace('/(tabs)/parties');
    }
  };

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const party = id ? getPartyById(id) : undefined;
  const balance = id ? getPartyBalance(id) : 0;
  const entries = id ? getPartyTransactions(id) : [];

  if (!party) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <ScreenHeader
          title={t('partyLedger')}
          showBack
          fallbackHref="/(tabs)/parties"
        />
        <View style={styles.missingBox}>
          <Text style={[styles.missingText, { color: theme.textSecondary }]}>
            {isLoading
              ? t('loadingParty')
              : status?.text || t('partyNotFound')}
          </Text>
          <PrimaryButton title={t('goBack')} onPress={handleGoBack} />
        </View>
      </View>
    );
  }

  const isSupplier = party.type === 'supplier';
  const isPositive = balance > 0;
  const isNegative = balance < 0;

  const balanceLabel = isSupplier
    ? isPositive
      ? t('advancePaidToSupplier')
      : isNegative
        ? t('youWillGive')
        : t('accountSettled')
    : isPositive
      ? t('youWillGet')
      : isNegative
        ? t('youWillGive')
        : t('accountSettled');

  const balanceColor = isSupplier
    ? isPositive
      ? theme.get
      : isNegative
        ? theme.give
        : theme.textSecondary
    : isPositive
      ? theme.get
      : isNegative
        ? theme.give
        : theme.textSecondary;

  const handleCall = () => {
    Linking.openURL(`tel:${party.phone}`).catch(() => {});
  };

  const handleOpenEdit = () => {
    setMenuVisible(false);
    setEditName(party.name);
    setEditPhone(party.phone);
    setEditError('');
    setEditModalVisible(true);
  };

  const handleSaveEdit = async () => {
    if (!editName.trim()) {
      setEditError(t('errPartyNameRequired'));
      return;
    }
    const cleanedPhone = editPhone.replace(/\D/g, '');
    if (cleanedPhone.length < 10) {
      setEditError(t('errValidPhone'));
      return;
    }

    setIsSavingEdit(true);
    setEditError('');
    try {
      await partiesRepo.update(user.id, party.id, {
        name: editName.trim(),
        phone: cleanedPhone,
      });
      await refreshLedger();
      setEditModalVisible(false);
      setStatus({ type: 'success', text: t('partyUpdatedMsg') });
    } catch (err) {
      setEditError(
        err instanceof Error ? err.message : t('errUnableSaveParty')
      );
    } finally {
      setIsSavingEdit(false);
    }
  };

  const handleOpenGenerateReport = () => {
    setMenuVisible(false);
    setReportModalVisible(true);
  };

  const handleDeleteParty = () => {
    setMenuVisible(false);
    confirmAction(
      t('deletePartyTitle'),
      t('deletePartyMsg', { name: party.name }),
      async () => {
        try {
          await partiesRepo.remove(user.id, party.id);
          await refreshLedger();
          router.replace(
            isSupplier
              ? { pathname: '/(tabs)/parties', params: { segment: 'supplier' } }
              : '/(tabs)/parties'
          );
        } catch (err) {
          setStatus({
            type: 'error',
            text: err instanceof Error ? err.message : t('errDeleteParty'),
          });
        }
      }
    );
  };

  const handleEditTx = (tx: Transaction) => {
    router.push({
      pathname: '/transaction/add',
      params: {
        mode: 'party',
        partyId: party.id,
        partyType: party.type,
        entryId: tx.id,
        type: tx.type,
        amount: String(tx.amount),
        paymentMethod: tx.paymentMethod ?? 'cash',
        note: tx.note ?? '',
        date: tx.date,
        siteId: tx.siteId ?? '',
        billUri: tx.billUri ?? '',
        billName: tx.billName ?? '',
        billMime: tx.billMime ?? '',
      },
    });
  };

  const handleDeleteTx = (txId: string) => {
    confirmAction(t('deleteEntryTitle'), t('deleteEntryMsg'), async () => {
      try {
        await transactionsRepo.remove(user.id, txId);
        await refreshLedger();
      } catch (err) {
        setStatus({
          type: 'error',
          text: err instanceof Error ? err.message : t('errDeleteTx'),
        });
      }
    });
  };

  const subtitleHint = isSupplier
    ? t('supplierDetailHint')
    : t('customerDetailHint');

  const customerSiteEntries = siteEntries
    .filter((entry) => {
      if (entry.customerId === party.id) return true;
      const siteObj = getSiteById(entry.siteId);
      return Boolean(!entry.customerId && siteObj?.customerId === party.id);
    })
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());

  const customerSiteTotal = customerSiteEntries.reduce((sum, entry) => {
    const isPositive = isPositiveLedgerFlow(
      entry.type === 'got' ? 'got' : 'gave',
      party.type
    );
    return sum + (isPositive ? entry.amount : -entry.amount);
  }, 0);

  const partyLinkedSiteIds = new Set<string>();
  for (const e of customerSiteEntries) partyLinkedSiteIds.add(e.siteId);
  for (const tx of entries) {
    if (tx.siteId) partyLinkedSiteIds.add(tx.siteId);
  }
  const partyLinkedSites = sites.filter((s) => partyLinkedSiteIds.has(s.id));

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={party.name}
        subtitle={`${isSupplier ? t('supplierLabel') : t('customerLabel')} • +91 ${party.phone}`}
        showBack
        fallbackHref={
          isSupplier
            ? { pathname: '/(tabs)/parties', params: { segment: 'supplier' } }
            : '/(tabs)/parties'
        }
        rightElement={
          <View style={styles.headerActions}>
            <Pressable
              onPress={handleCall}
              accessibilityRole="button"
              accessibilityLabel="Call party"
              hitSlop={8}
              style={[styles.iconBtn, { backgroundColor: theme.primaryLight }]}>
              <AppIcon name="phone" size={18} color={theme.primary} />
            </Pressable>
            <Pressable
              onPress={() => setMenuVisible(true)}
              accessibilityRole="button"
              accessibilityLabel={t('moreOptions')}
              hitSlop={8}
              style={[
                styles.iconBtn,
                { backgroundColor: theme.backgroundElement },
              ]}>
              <AppIcon name="moreVert" size={20} color={theme.text} />
            </Pressable>
          </View>
        }
      />

      <View style={styles.body}>
        <View
          style={[
            styles.balanceCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.balanceLeft}>
            <Text style={[styles.balanceLabel, { color: theme.textSecondary }]}>
              {balanceLabel}
            </Text>
            <Text style={[styles.hintSub, { color: theme.textSecondary }]}>
              {subtitleHint}
            </Text>
          </View>
          <Text style={[styles.balanceAmount, { color: balanceColor }]}>
            {formatCurrency(balance)}
          </Text>
        </View>

        {status ? (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor:
                  status.type === 'success' ? theme.getLight : theme.giveLight,
                borderColor:
                  status.type === 'success' ? theme.get : theme.give,
              },
            ]}>
            <Text
              style={[
                styles.errorBannerText,
                {
                  color: status.type === 'success' ? theme.get : theme.give,
                },
              ]}>
              {status.text}
            </Text>
          </View>
        ) : null}

        <FlatList
          data={entries}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={isLoading}
              onRefresh={refreshLedger}
              tintColor={theme.primary}
            />
          }
          renderItem={({ item }) => (
            <TransactionRow
              transaction={item}
              partyType={party.type}
              siteName={item.siteId ? getSiteById(item.siteId)?.name : undefined}
              onEdit={handleEditTx}
              onDelete={handleDeleteTx}
            />
          )}
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.emptyText, { color: theme.textSecondary }]}>
                {isSupplier
                  ? t('noSupplierPayments')
                  : t('noTransactionsYet')}
              </Text>
            </View>
          }
          ListFooterComponent={
            <View style={styles.siteBillsSection}>
                <View style={styles.siteBillsHeader}>
                  <Text style={[styles.siteBillsTitle, { color: theme.text }]}>
                    {t('siteBillsBreakdown', {
                      count: customerSiteEntries.length,
                    })}
                  </Text>
                  <Text
                    style={[
                      styles.siteBillsTotal,
                      {
                        color:
                          customerSiteTotal > 0
                            ? theme.get
                            : customerSiteTotal < 0
                              ? theme.give
                              : theme.textSecondary,
                      },
                    ]}>
                    {formatSignedCurrency(customerSiteTotal)}
                  </Text>
                </View>

                {customerSiteEntries.length === 0 ? (
                  <View
                    style={[
                      styles.emptyCard,
                      {
                        backgroundColor: theme.surface,
                        borderColor: theme.border,
                      },
                    ]}>
                    <Text
                      style={[styles.emptyText, { color: theme.textSecondary }]}>
                      {t('noCustomerSiteBills')}
                    </Text>
                  </View>
                ) : (
                  <View style={styles.siteBillsList}>
                    {customerSiteEntries.map((entry) => {
                      const siteObj = getSiteById(entry.siteId);
                      const isGot = entry.type === 'got';
                      const isPositive = isPositiveLedgerFlow(
                        isGot ? 'got' : 'gave',
                        party.type
                      );
                      const entryPrefix = isSupplier
                        ? isGot
                          ? `${t('purchaseLabel')} `
                          : `${t('paymentLabel')} `
                        : isGot
                          ? t('gotPrefix')
                          : t('gavePrefix');
                      return (
                        <Pressable
                          key={entry.id}
                          onPress={() =>
                            router.push({
                              pathname: '/site/[id]',
                              params: { id: entry.siteId },
                            })
                          }
                          style={({ pressed }) => [
                            styles.siteBillCard,
                            {
                              backgroundColor: theme.surface,
                              borderColor: theme.border,
                              opacity: pressed ? 0.85 : 1,
                            },
                          ]}>
                          <View style={styles.siteBillTop}>
                            <View style={styles.siteBillLeft}>
                              <View style={styles.siteBadgeRow}>
                                <AppIcon
                                  name="site"
                                  size={14}
                                  color={theme.primary}
                                />
                                <Text
                                  style={[
                                    styles.siteBillName,
                                    { color: theme.primary },
                                  ]}
                                  numberOfLines={1}>
                                  {siteObj?.name ?? t('sitesTitle')}
                                </Text>
                              </View>
                              <Text
                                style={[
                                  styles.siteBillMeta,
                                  { color: theme.textSecondary },
                                ]}>
                                {formatShortDate(entry.date, language)}
                                {entry.note ? ` • ${entry.note}` : ''}
                              </Text>
                            </View>

                            <View style={styles.siteBillRight}>
                              <Text
                                style={[
                                  styles.siteBillAmount,
                                  { color: isPositive ? theme.get : theme.give },
                                ]}>
                                {entryPrefix}
                                {formatCurrency(entry.amount)}
                              </Text>
                            </View>
                          </View>

                          {entry.billUri ? (
                            <Pressable
                              onPress={(e) => {
                                e.stopPropagation();
                                void openOrShareAttachment({
                                  uri: entry.billUri,
                                  name: entry.billName,
                                  mimeType: entry.billMime,
                                }).catch(() =>
                                  setStatus({
                                    type: 'error',
                                    text: t('errOpenBillFile'),
                                  })
                                );
                              }}
                              style={[
                                styles.billPill,
                                {
                                  backgroundColor: theme.primaryLight,
                                  borderColor: theme.primary,
                                },
                              ]}>
                              <AppIcon
                                name="attach"
                                size={14}
                                color={theme.primary}
                              />
                              <Text
                                style={[
                                  styles.billPillText,
                                  { color: theme.primary },
                                ]}
                                numberOfLines={1}>
                                {t('viewBillPrefix', {
                                  name:
                                    entry.billName || t('attachmentFallback'),
                                })}
                              </Text>
                            </Pressable>
                          ) : null}
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
          }
        />
      </View>

      <View
        style={[
          styles.bottomBar,
          {
            backgroundColor: theme.surface,
            borderTopColor: theme.border,
            paddingBottom: Math.max(insets.bottom, Spacing.two) + 6,
          },
        ]}>
        <View style={styles.bottomInner}>
          {isSupplier ? (
            <>
              <PrimaryButton
                title={t('purchaseBtn')}
                variant="give"
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: {
                      mode: 'party',
                      partyId: party.id,
                      partyType: 'supplier',
                      type: 'got',
                    },
                  })
                }
              />
              <PrimaryButton
                title={t('paymentBtn')}
                variant="get"
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: {
                      mode: 'party',
                      partyId: party.id,
                      partyType: 'supplier',
                      type: 'gave',
                    },
                  })
                }
              />
            </>
          ) : (
            <>
              <PrimaryButton
                title={t('youGaveBtn')}
                variant="give"
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: { mode: 'party', partyId: party.id, type: 'gave' },
                  })
                }
              />
              <PrimaryButton
                title={t('youGotBtn')}
                variant="get"
                style={styles.actionBtn}
                onPress={() =>
                  router.push({
                    pathname: '/transaction/add',
                    params: { mode: 'party', partyId: party.id, type: 'got' },
                  })
                }
              />
            </>
          )}
        </View>
      </View>

      {/* 3-Dots Action Menu Modal */}
      <Modal
        visible={menuVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuVisible(false)}>
        <Pressable
          style={styles.menuBackdrop}
          onPress={() => setMenuVisible(false)}>
          <Pressable
            style={[
              styles.menuCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}
            onPress={() => {}}>
            <Pressable
              onPress={handleOpenEdit}
              style={({ pressed }) => [
                styles.menuOption,
                { opacity: pressed ? 0.7 : 1 },
              ]}>
              <AppIcon name="edit" size={18} color={theme.primary} />
              <Text style={[styles.menuOptionText, { color: theme.text }]}>
                {t('edit')}
              </Text>
            </Pressable>

            <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

            <Pressable
              onPress={handleOpenGenerateReport}
              style={({ pressed }) => [
                styles.menuOption,
                { opacity: pressed ? 0.7 : 1 },
              ]}>
              <AppIcon name="pdf" size={18} color={theme.primary} />
              <Text style={[styles.menuOptionText, { color: theme.text }]}>
                {t('generateReport')}
              </Text>
            </Pressable>

            <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

            <Pressable
              onPress={handleDeleteParty}
              style={({ pressed }) => [
                styles.menuOption,
                { opacity: pressed ? 0.7 : 1 },
              ]}>
              <AppIcon name="delete" size={18} color={theme.give} />
              <Text style={[styles.menuOptionText, { color: theme.give }]}>
                {t('delete')}
              </Text>
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>

      {/* Edit Party Modal */}
      <Modal
        visible={editModalVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setEditModalVisible(false)}>
        <View
          ref={modalContainerRef}
          style={[styles.modalBackdrop, { paddingBottom: bottomOverlap }]}>
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setEditModalVisible(false)}>
            <Pressable
              style={[
                styles.modalCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}
              onPress={() => {}}>
              <ScrollView
                keyboardShouldPersistTaps="handled"
                showsVerticalScrollIndicator={false}>
                <Text style={[styles.modalTitle, { color: theme.text }]}>
                  {t('editPartyTitle')}
                </Text>

                <FormInput
                  label={t('partyName')}
                  value={editName}
                  onChangeText={setEditName}
                  placeholder={t('partyName')}
                />

                <FormInput
                  label={t('mobileNumber')}
                  prefix="+91"
                  value={editPhone}
                  onChangeText={setEditPhone}
                  keyboardType="phone-pad"
                  maxLength={10}
                  placeholder={t('tenDigitPlaceholder')}
                />

                {editError ? (
                  <Text style={[styles.formError, { color: theme.give }]}>
                    {editError}
                  </Text>
                ) : null}

                <View style={styles.modalActions}>
                  <PrimaryButton
                    title={t('cancel')}
                    variant="outline"
                    style={styles.halfBtn}
                    onPress={() => setEditModalVisible(false)}
                  />
                  <PrimaryButton
                    title={isSavingEdit ? t('saving') : t('save')}
                    style={styles.halfBtn}
                    onPress={handleSaveEdit}
                    disabled={isSavingEdit}
                  />
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </View>
      </Modal>

      <ReportGeneratorModal
        visible={reportModalVisible}
        mode="party"
        party={party}
        sites={partyLinkedSites}
        onClose={() => setReportModalVisible(false)}
        onExported={(filename) =>
          setStatus({
            type: 'success',
            text: t('sharedDownloadedMsg', { filename }),
          })
        }
        onError={(message) =>
          setStatus({ type: 'error', text: message })
        }
      />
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
    gap: Spacing.three,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  iconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  balanceCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two,
  },
  balanceLeft: {
    flex: 1,
  },
  balanceLabel: {
    fontSize: 15,
    fontWeight: '700',
  },
  hintSub: {
    fontSize: 11,
    marginTop: 2,
  },
  balanceAmount: {
    fontSize: 22,
    fontWeight: '800',
  },
  errorBanner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  errorBannerText: {
    fontSize: 13,
    fontWeight: '600',
  },
  listContent: {
    gap: 10,
    paddingBottom: Spacing.four,
  },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.four,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  bottomBar: {
    borderTopWidth: 1,
    paddingTop: Spacing.two + 4,
    paddingHorizontal: Spacing.three,
  },
  bottomInner: {
    flexDirection: 'row',
    gap: Spacing.two + 4,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  actionBtn: {
    flex: 1,
  },
  missingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.three,
    padding: Spacing.four,
  },
  missingText: {
    fontSize: 15,
    textAlign: 'center',
  },
  menuBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.25)',
    alignItems: 'flex-end',
    paddingTop: 64,
    paddingRight: Spacing.three,
  },
  menuCard: {
    width: 210,
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.18,
    shadowRadius: 12,
    elevation: 8,
  },
  menuOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  menuOptionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  menuDivider: {
    height: 1,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  modalDismissLayer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  centerBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  modalCard: {
    width: '100%',
    maxWidth: 420,
    maxHeight: '88%',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + 2,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  modalSub: {
    fontSize: 13,
    marginBottom: 4,
  },
  formError: {
    fontSize: 13,
    marginBottom: Spacing.two,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 10,
  },
  halfBtn: {
    flex: 1,
  },
  periodWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginVertical: 4,
  },
  periodChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  periodChipText: {
    fontSize: 12,
    fontWeight: '700',
  },
  reportBtns: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
    marginVertical: 4,
  },
  exportBtn: {
    flex: 1,
    minWidth: 120,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    paddingVertical: 12,
  },
  exportBtnText: {
    flexShrink: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  siteBillsSection: {
    marginTop: Spacing.three,
    gap: 10,
  },
  siteBillsHeader: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  siteBillsTitle: {
    flex: 1,
    minWidth: 0,
    fontSize: 15,
    fontWeight: '700',
  },
  siteBillsTotal: {
    flexShrink: 0,
    fontSize: 15,
    fontWeight: '800',
  },
  siteBillsList: {
    gap: 10,
  },
  siteBillCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: 8,
  },
  siteBillTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  siteBillLeft: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  siteBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  siteBillName: {
    fontSize: 14,
    fontWeight: '700',
  },
  siteBillMeta: {
    fontSize: 12,
  },
  siteBillRight: {
    flexShrink: 0,
    maxWidth: '42%',
    alignItems: 'flex-end',
  },
  siteBillAmount: {
    fontSize: 15,
    fontWeight: '800',
  },
  billPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 10,
    paddingVertical: 5,
    maxWidth: '100%',
  },
  billPillText: {
    flexShrink: 1,
    fontSize: 12,
    fontWeight: '700',
  },
});
