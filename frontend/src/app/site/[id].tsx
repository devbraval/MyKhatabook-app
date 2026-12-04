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

import {
  AmountWithBillInput,
  type BillAttachmentValue,
} from '@/components/khatabook/AmountWithBillInput';
import { CustomerDropdown } from '@/components/khatabook/CustomerDropdown';
import { ReportGeneratorModal } from '@/components/khatabook/ReportGeneratorModal';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { DatePickerField } from '@/components/ui/DatePickerField';
import { FormInput } from '@/components/ui/FormInput';
import { useKeyboardOverlap } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { sitesRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';
import { openOrShareAttachment } from '@/services/fileSharing';
import { PartyType, SiteEntry, TransactionType } from '@/types/khatabook';
import { confirmAction } from '@/utils/confirm';
import {
  formatCurrency,
  formatShortDate,
  formatSignedCurrency,
} from '@/utils/format';
import { isPositiveLedgerFlow } from '@/utils/ledgerAnalytics';

export default function SiteDetailScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { language, t } = useLanguage();

  const { user, isAuthenticated } = useAuth();
  const {
    customers,
    suppliers,
    transactions,
    getSiteById,
    getPartyById,
    getSiteEntries,
    getSiteTotal,
    getSiteBreakdown,
    isLoading,
    refreshLedger,
  } = useLedger();

  const { containerRef: modalContainerRef, bottomOverlap } =
    useKeyboardOverlap(8, { inModal: true });

  const [modalVisible, setModalVisible] = useState(false);
  const [menuVisible, setMenuVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [editingEntry, setEditingEntry] = useState<SiteEntry | null>(null);
  const [entryPartyType, setEntryPartyType] = useState<PartyType>('customer');
  const [entryCustomerId, setEntryCustomerId] = useState('');
  const [entryType, setEntryType] = useState<TransactionType>('gave');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [bill, setBill] = useState<BillAttachmentValue>({
    billUri: '',
    billName: '',
    billMime: '',
  });
  const [entryDate, setEntryDate] = useState(() => new Date().toISOString());
  const [formError, setFormError] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const site = id ? getSiteById(id) : undefined;
  const customer = site ? getPartyById(site.customerId) : undefined;
  const entries = site ? getSiteEntries(site.id) : [];
  const totalAmount = site ? getSiteTotal(site.id) : 0;
  const siteBreakdown = site
    ? getSiteBreakdown(site.id)
    : { getting: 0, giving: 0, net: 0 };
  const netColor =
    totalAmount > 0 ? theme.get : totalAmount < 0 ? theme.give : theme.text;

  const sitePartyIds = new Set<string>();
  if (site?.customerId) sitePartyIds.add(site.customerId);
  for (const e of entries) {
    if (e.customerId) sitePartyIds.add(e.customerId);
  }
  for (const tx of transactions) {
    if (tx.siteId === site?.id) sitePartyIds.add(tx.partyId);
  }
  const siteCustomers = customers.filter((c) => sitePartyIds.has(c.id));
  const siteSuppliers = suppliers.filter((s) => sitePartyIds.has(s.id));

  if (!site) {
    return (
      <View style={[styles.screen, { backgroundColor: theme.background }]}>
        <ScreenHeader
          title={t('siteDetails')}
          showBack
          fallbackHref="/(tabs)/sites"
        />
        <View style={styles.missingBox}>
          <Text style={[styles.missingText, { color: theme.textSecondary }]}>
            {isLoading ? t('loadingSite') : t('siteNotFound')}
          </Text>
          <PrimaryButton
            title={t('goBack')}
            onPress={() => router.replace('/(tabs)/sites')}
          />
        </View>
      </View>
    );
  }

  const openAddEntryModal = () => {
    setEditingEntry(null);
    const defaultPartyId = site.customerId || '';
    const defaultParty = defaultPartyId ? getPartyById(defaultPartyId) : undefined;
    const nextPartyType: PartyType =
      defaultParty?.type === 'supplier' ? 'supplier' : 'customer';
    setEntryPartyType(nextPartyType);
    setEntryCustomerId(defaultPartyId);
    setEntryType(nextPartyType === 'supplier' ? 'got' : 'gave');
    setAmount('');
    setNote('');
    setBill({ billUri: '', billName: '', billMime: '' });
    setEntryDate(new Date().toISOString());
    setFormError('');
    setModalVisible(true);
  };

  const openEditEntryModal = (entry: SiteEntry) => {
    setEditingEntry(entry);
    const linkedPartyId = entry.customerId || site.customerId || '';
    const linkedParty = linkedPartyId ? getPartyById(linkedPartyId) : undefined;
    setEntryPartyType(linkedParty?.type === 'supplier' ? 'supplier' : 'customer');
    setEntryCustomerId(linkedPartyId);
    setEntryType(entry.type === 'got' ? 'got' : 'gave');
    setAmount(String(entry.amount));
    setNote(entry.note ?? '');
    setBill({
      billUri: entry.billUri ?? '',
      billName: entry.billName ?? '',
      billMime: entry.billMime ?? '',
    });
    setEntryDate(entry.date);
    setFormError('');
    setModalVisible(true);
  };

  const handleSaveEntry = async () => {
    const numericAmount = Number(amount);
    if (!amount.trim() || Number.isNaN(numericAmount) || numericAmount <= 0) {
      setFormError(t('errAmountGreaterZero'));
      return;
    }

    const cleanAmount = numericAmount;

    setIsSaving(true);
    setFormError('');
    try {
      if (editingEntry) {
        await sitesRepo.updateEntry(user.id, editingEntry.id, {
          customerId: entryCustomerId,
          type: entryType,
          amount: cleanAmount,
          note: note.trim(),
          billUri: bill.billUri,
          billName: bill.billName,
          billMime: bill.billMime,
          date: entryDate,
        });
      } else {
        await sitesRepo.addEntry(user.id, {
          siteId: site.id,
          customerId: entryCustomerId,
          type: entryType,
          amount: cleanAmount,
          note: note.trim(),
          billUri: bill.billUri,
          billName: bill.billName,
          billMime: bill.billMime,
          date: entryDate,
        });
      }
      setModalVisible(false);
      await refreshLedger();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : t('errUnableSaveSiteEntry')
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteEntry = (entryId: string) => {
    confirmAction(t('deleteSiteBillTitle'), t('removeSiteBillMsg'), async () => {
      try {
        await sitesRepo.removeEntry(user.id, entryId);
        await refreshLedger();
      } catch (err) {
        setError(
          err instanceof Error ? err.message : t('errDeleteSiteEntry')
        );
      }
    });
  };

  const handleOpenEditSite = () => {
    setMenuVisible(false);
    router.push({
      pathname: '/site/add',
      params: { siteId: site.id },
    });
  };

  const handleOpenGenerateReport = () => {
    setMenuVisible(false);
    setStatusBanner(null);
    setReportModalVisible(true);
  };

  const handleDeleteSite = () => {
    setMenuVisible(false);
    confirmAction(
      t('deleteSiteTitle'),
      t('deleteSiteMsg', { name: site.name }),
      async () => {
        try {
          await sitesRepo.removeSite(user.id, site.id);
          await refreshLedger();
          router.replace('/(tabs)/sites');
        } catch (err) {
          setError(
            err instanceof Error ? err.message : t('errDeleteSite')
          );
        }
      }
    );
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={site.name}
        subtitle={site.location || t('builderSiteFallback')}
        showBack
        fallbackHref="/(tabs)/sites"
        rightElement={
          <Pressable
            onPress={() => setMenuVisible(true)}
            accessibilityRole="button"
            accessibilityLabel={t('moreOptions')}
            hitSlop={8}
            style={[
              styles.headerIconBtn,
              { backgroundColor: theme.backgroundElement },
            ]}>
            <AppIcon name="moreVert" size={20} color={theme.text} />
          </Pressable>
        }
      />

      <View style={styles.body}>
        <View
          style={[
            styles.summaryCard,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <View style={styles.summaryTop}>
            <View>
              <Text style={[styles.summaryLabel, { color: theme.textSecondary }]}>
                {t('siteNetBalance')}
              </Text>
              <Text style={[styles.summaryAmount, { color: netColor }]}>
                {formatSignedCurrency(totalAmount)}
              </Text>
            </View>
            <View
              style={[styles.entryBadge, { backgroundColor: theme.primaryLight }]}>
              <Text style={[styles.entryBadgeText, { color: theme.primary }]}>
                {entries.length}{' '}
                {entries.length === 1 ? t('billSingular') : t('billPlural')}
              </Text>
            </View>
          </View>

          <View
            style={[
              styles.breakdownRow,
              {
                backgroundColor: theme.backgroundElement,
                borderColor: theme.border,
              },
            ]}>
            <View style={styles.breakdownCell}>
              <Text
                style={[
                  styles.breakdownLabel,
                  { color: theme.textSecondary },
                ]}>
                {t('gettingCol')}
              </Text>
              <Text style={[styles.breakdownValue, { color: theme.get }]}>
                {formatCurrency(siteBreakdown.getting)}
              </Text>
            </View>
            <View
              style={[styles.breakdownDivider, { backgroundColor: theme.border }]}
            />
            <View style={styles.breakdownCell}>
              <Text
                style={[
                  styles.breakdownLabel,
                  { color: theme.textSecondary },
                ]}>
                {t('givingCol')}
              </Text>
              <Text style={[styles.breakdownValue, { color: theme.give }]}>
                {formatCurrency(siteBreakdown.giving)}
              </Text>
            </View>
          </View>

          {customer ? (
            <View
              style={[styles.customerBar, { borderTopColor: theme.border }]}>
              <Pressable
                onPress={() =>
                  router.push({
                    pathname: '/party/[id]',
                    params: { id: customer.id },
                  })
                }
                style={styles.customerInfo}>
                <Text style={[styles.customerName, { color: theme.text }]}>
                  {customer.type === 'supplier'
                    ? t('supplierLabel')
                    : t('customerLabel')}
                  : {customer.name}
                </Text>
                <Text
                  style={[
                    styles.customerPhone,
                    { color: theme.textSecondary },
                  ]}>
                  +91 {customer.phone}
                </Text>
              </Pressable>
              <Pressable
                onPress={() =>
                  Linking.openURL(`tel:${customer.phone}`).catch(() => {})
                }
                style={[
                  styles.callBtn,
                  { backgroundColor: theme.getLight },
                ]}>
                <AppIcon name="phone" size={16} color={theme.get} />
              </Pressable>
            </View>
          ) : null}
        </View>

        {statusBanner ? (
          <View
            style={[
              styles.errorBanner,
              {
                backgroundColor:
                  statusBanner.type === 'success'
                    ? theme.getLight
                    : theme.giveLight,
                borderColor:
                  statusBanner.type === 'success' ? theme.get : theme.give,
              },
            ]}>
            <Text
              style={[
                styles.errorBannerText,
                {
                  color:
                    statusBanner.type === 'success' ? theme.get : theme.give,
                },
              ]}>
              {statusBanner.text}
            </Text>
          </View>
        ) : null}

        {error ? (
          <View
            style={[
              styles.errorBanner,
              { backgroundColor: theme.giveLight, borderColor: theme.give },
            ]}>
            <Text style={[styles.errorBannerText, { color: theme.give }]}>
              {error}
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
          renderItem={({ item }) => {
            const entryCustomer = item.customerId
              ? getPartyById(item.customerId)
              : customer;
            const isGot = item.type === 'got';
            const isSupp = entryCustomer?.type === 'supplier';
            const isPositive = isPositiveLedgerFlow(
              isGot ? 'got' : 'gave',
              entryCustomer?.type
            );
            const entryColor = isPositive ? theme.get : theme.give;
            const entryPrefix = isSupp
              ? isGot
                ? `${t('purchaseLabel')} `
                : `${t('paymentLabel')} `
              : isGot
                ? t('gotPrefix')
                : t('gavePrefix');
            return (
              <View
                style={[
                  styles.entryCard,
                  { backgroundColor: theme.surface, borderColor: theme.border },
                ]}>
                <View style={styles.entryMain}>
                  <View style={styles.entryLeft}>
                    <Text
                      style={[
                        styles.entryAmount,
                        { color: entryColor },
                      ]}>
                      {entryPrefix}
                      {formatCurrency(item.amount)}
                    </Text>
                    <Text
                      style={[
                        styles.customerPhone,
                        { color: theme.primary, fontWeight: '600' },
                      ]}>
                      {entryCustomer ? `${entryCustomer.name} • ` : ''}
                      {isSupp
                        ? isGot
                          ? t('purchaseLabel')
                          : t('paymentLabel')
                        : isGot
                          ? t('youGot')
                          : t('youGave')}
                    </Text>
                    <Text
                      style={[
                        styles.entryDate,
                        { color: theme.textSecondary },
                      ]}>
                      {formatShortDate(item.date, language)}
                      {item.note ? ` • ${item.note}` : ''}
                    </Text>
                  </View>

                  <View style={styles.entryActions}>
                    <Pressable
                      onPress={() => openEditEntryModal(item)}
                      hitSlop={8}
                      style={styles.iconBtn}>
                      <AppIcon name="edit" size={17} color={theme.primary} />
                    </Pressable>
                    <Pressable
                      onPress={() => handleDeleteEntry(item.id)}
                      hitSlop={8}
                      style={styles.iconBtn}>
                      <AppIcon
                        name="delete"
                        size={17}
                        color={theme.textSecondary}
                      />
                    </Pressable>
                  </View>
                </View>

                {item.billUri ? (
                  <Pressable
                    onPress={() =>
                      openOrShareAttachment({
                        uri: item.billUri,
                        name: item.billName,
                        mimeType: item.billMime,
                      }).catch(() =>
                        setError(t('errOpenBillFile'))
                      )
                    }
                    style={[
                      styles.billPill,
                      {
                        backgroundColor: theme.primaryLight,
                        borderColor: theme.primary,
                      },
                    ]}>
                    <AppIcon name="attach" size={15} color={theme.primary} />
                    <Text
                      style={[styles.billPillText, { color: theme.primary }]}
                      numberOfLines={1}>
                      {t('viewBillPrefix', {
                        name: item.billName || t('attachmentFallback'),
                      })}
                    </Text>
                  </Pressable>
                ) : null}
              </View>
            );
          }}
          ListEmptyComponent={
            <View
              style={[
                styles.emptyCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.emptyTitle, { color: theme.text }]}>
                {t('noBillsRecordedYet')}
              </Text>
              <Text
                style={[styles.emptySub, { color: theme.textSecondary }]}>
                {t('noBillsRecordedSub')}
              </Text>
            </View>
          }
        />

        <View
          style={[
            styles.bottomBar,
            {
              backgroundColor: theme.surface,
              borderTopColor: theme.border,
              paddingBottom: Math.max(insets.bottom, Spacing.three),
            },
          ]}>
          <PrimaryButton
            title={t('addAmountAndBill')}
            onPress={openAddEntryModal}
          />
        </View>
      </View>

      <Modal
        visible={modalVisible}
        transparent
        statusBarTranslucent
        animationType="fade"
        onRequestClose={() => setModalVisible(false)}>
        <View
          ref={modalContainerRef}
          style={[styles.modalBackdrop, { paddingBottom: bottomOverlap }]}>
          <Pressable
            style={styles.modalDismissLayer}
            onPress={() => setModalVisible(false)}>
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
                  {editingEntry ? t('editSiteBill') : t('addSiteBill')}
                </Text>

                <View style={styles.modalActions}>
                  {(['customer', 'supplier'] as PartyType[]).map((mode) => {
                    const active = entryPartyType === mode;
                    const isSupp = mode === 'supplier';
                    return (
                      <PrimaryButton
                        key={mode}
                        title={isSupp ? t('supplierLabel') : t('customerLabel')}
                        variant={active ? 'primary' : 'outline'}
                        style={styles.halfBtn}
                        onPress={() => {
                          setEntryPartyType(mode);
                          setEntryCustomerId('');
                          setEntryType(isSupp ? 'got' : 'gave');
                        }}
                      />
                    );
                  })}
                </View>

                <CustomerDropdown
                  label={
                    entryPartyType === 'supplier'
                      ? t('selectSupplierLabel')
                      : t('selectCustomerLabel')
                  }
                  partyType={entryPartyType}
                  customers={entryPartyType === 'supplier' ? suppliers : customers}
                  selectedCustomerId={entryCustomerId}
                  allowClear
                  onSelect={setEntryCustomerId}
                />

                {entryCustomerId ? (
                  <>
                    <View style={styles.modalActions}>
                      {entryPartyType === 'supplier' ? (
                        <>
                          <PrimaryButton
                            title={t('purchaseBtn')}
                            variant={entryType === 'got' ? 'give' : 'outline'}
                            style={styles.halfBtn}
                            onPress={() => setEntryType('got')}
                          />
                          <PrimaryButton
                            title={t('paymentBtn')}
                            variant={entryType === 'gave' ? 'get' : 'outline'}
                            style={styles.halfBtn}
                            onPress={() => setEntryType('gave')}
                          />
                        </>
                      ) : (
                        <>
                          <PrimaryButton
                            title={t('youGaveBtn')}
                            variant={entryType === 'gave' ? 'give' : 'outline'}
                            style={styles.halfBtn}
                            onPress={() => setEntryType('gave')}
                          />
                          <PrimaryButton
                            title={t('youGotBtn')}
                            variant={entryType === 'got' ? 'get' : 'outline'}
                            style={styles.halfBtn}
                            onPress={() => setEntryType('got')}
                          />
                        </>
                      )}
                    </View>
                    <Text
                      style={[
                        styles.modalDirectionHint,
                        { color: theme.textSecondary },
                      ]}>
                      {entryPartyType === 'supplier'
                        ? entryType === 'got'
                          ? t('hintSupplierPurchase')
                          : t('hintSupplierPayment')
                        : entryType === 'gave'
                          ? t('hintCustomerGave')
                          : t('hintCustomerGot')}
                    </Text>
                  </>
                ) : null}

                <AmountWithBillInput
                  label={t('amountAndBillLabel')}
                  amount={amount}
                  onChangeAmount={setAmount}
                  bill={bill}
                  onChangeBill={setBill}
                />

                <DatePickerField
                  label={t('billDate')}
                  valueIso={entryDate}
                  onChangeIso={setEntryDate}
                />

                <FormInput
                  label={t('noteOptionalLabel')}
                  placeholder={t('siteModalNotePlaceholder')}
                  value={note}
                  onChangeText={setNote}
                />

                {formError ? (
                  <Text style={[styles.formError, { color: theme.give }]}>
                    {formError}
                  </Text>
                ) : null}

                <View style={styles.modalActions}>
                  <PrimaryButton
                    title={t('cancel')}
                    variant="outline"
                    style={styles.halfBtn}
                    onPress={() => setModalVisible(false)}
                  />
                  <PrimaryButton
                    title={isSaving ? t('saving') : t('save')}
                    style={styles.halfBtn}
                    onPress={handleSaveEntry}
                    disabled={isSaving}
                  />
                </View>
              </ScrollView>
            </Pressable>
          </Pressable>
        </View>
      </Modal>

      {/* 3-Dots Action Menu Modal */}
      <Modal
        visible={menuVisible}
        transparent
        statusBarTranslucent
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
              onPress={handleOpenEditSite}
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
              onPress={handleDeleteSite}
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

      <ReportGeneratorModal
        visible={reportModalVisible}
        mode="site"
        site={site}
        customers={siteCustomers.length > 0 ? siteCustomers : customers}
        suppliers={siteSuppliers.length > 0 ? siteSuppliers : suppliers}
        onClose={() => setReportModalVisible(false)}
        onExported={(filename) =>
          setStatusBanner({
            type: 'success',
            text: t('sharedDownloadedMsg', { filename }),
          })
        }
        onError={(message) =>
          setStatusBanner({ type: 'error', text: message })
        }
      />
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
  },
  headerIconBtn: {
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryCard: {
    margin: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + 2,
  },
  summaryTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  summaryLabel: { fontSize: 13, fontWeight: '500' },
  summaryAmount: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  entryBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radius.full,
  },
  entryBadgeText: { fontSize: 12, fontWeight: '700' },
  breakdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 8,
    paddingHorizontal: 10,
  },
  breakdownCell: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2, paddingHorizontal: 4 },
  breakdownLabel: { fontSize: 11, fontWeight: '600', textAlign: 'center' },
  breakdownValue: { fontSize: 15, fontWeight: '800' },
  breakdownDivider: { width: 1, height: 28 },
  customerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    paddingTop: Spacing.two + 2,
    gap: 10,
  },
  customerInfo: { flex: 1, minWidth: 0, gap: 2 },
  customerName: { fontSize: 14, fontWeight: '700' },
  customerPhone: { fontSize: 12 },
  callBtn: {
    flexShrink: 0,
    width: 36,
    height: 36,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
  errorBanner: {
    marginHorizontal: Spacing.three,
    marginBottom: Spacing.two,
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 10,
  },
  errorBannerText: { fontSize: 13, fontWeight: '600' },
  listContent: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
    gap: 10,
  },
  entryCard: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: Spacing.three,
    gap: 8,
  },
  entryMain: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  entryLeft: { flex: 1, minWidth: 0, gap: 2 },
  entryAmount: { fontSize: 16, fontWeight: '800' },
  entryDate: { fontSize: 12 },
  entryActions: { flexShrink: 0, flexDirection: 'row', alignItems: 'center', gap: 10 },
  iconBtn: { padding: 4 },
  billPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 6,
    alignSelf: 'flex-start',
    maxWidth: '100%',
  },
  billPillText: { fontSize: 12, fontWeight: '700', flexShrink: 1 },
  emptyCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.four,
    alignItems: 'center',
    gap: 6,
    marginTop: Spacing.two,
  },
  emptyTitle: { fontSize: 16, fontWeight: '700' },
  emptySub: { fontSize: 13, textAlign: 'center' },
  bottomBar: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two + 4,
  },
  missingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
    gap: Spacing.three,
  },
  missingText: { fontSize: 15 },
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
  modalCard: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  modalTitle: { fontSize: 18, fontWeight: '700', marginBottom: Spacing.three },
  formError: { fontSize: 13, fontWeight: '500', marginBottom: Spacing.two },
  modalDirectionHint: { fontSize: 12, marginTop: 6, marginBottom: Spacing.two },
  modalActions: { flexDirection: 'row', gap: 10, marginTop: 4 },
  halfBtn: { flex: 1 },
});
