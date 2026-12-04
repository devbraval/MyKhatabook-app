import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { LanguagePicker } from '@/components/khatabook/LanguagePicker';
import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { seedDemoDataForUser } from '@/db/seedDemoData';
import { useTheme } from '@/hooks/use-theme';
import { exportCompleteBackup } from '@/services/backupService';
import { confirmAction } from '@/utils/confirm';

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { t } = useLanguage();
  const { user, refreshProfile, updateProfile, logout } = useAuth();
  const { customers, suppliers, sites, refreshLedger } = useLedger();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [businessName, setBusinessName] = useState(user?.businessName ?? '');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [isSeedingDemo, setIsSeedingDemo] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  useEffect(() => {
    setName(user?.name ?? '');
    setBusinessName(user?.businessName ?? '');
  }, [user?.name, user?.businessName]);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([refreshProfile(), refreshLedger()]);
    } finally {
      setIsRefreshing(false);
    }
  }, [refreshProfile, refreshLedger]);

  useFocusEffect(
    useCallback(() => {
      refreshLedger();
    }, [refreshLedger])
  );

  const handleSaveProfile = async () => {
    if (!name.trim() || !businessName.trim()) {
      setStatusMessage({
        type: 'error',
        text: t('errOwnerAndBusinessRequired'),
      });
      return;
    }

    setIsSaving(true);
    setStatusMessage(null);
    try {
      await updateProfile({ name, businessName });
      setIsEditing(false);
      setStatusMessage({
        type: 'success',
        text: t('profileSavedOffline'),
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : t('errFailedUpdateProfile'),
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleExportCompleteBackup = async () => {
    if (!user) return;
    setIsBackingUp(true);
    setStatusMessage(null);
    try {
      const { filename } = await exportCompleteBackup(user);
      setStatusMessage({
        type: 'success',
        text: t('zipBackupReady', { filename }),
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : t('errFailedCreateBackup'),
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleLoadSampleData = () => {
    if (!user) return;
    confirmAction(
      t('loadSampleDataConfirmTitle'),
      t('loadSampleDataConfirmMsg'),
      async () => {
        setIsSeedingDemo(true);
        setStatusMessage(null);
        try {
          const summary = await seedDemoDataForUser(user.id);
          await refreshLedger();
          setStatusMessage({
            type: 'success',
            text: t('sampleDataLoadedMsg', {
              customers: summary.customers,
              suppliers: summary.suppliers,
              sites: summary.sites,
              transactions: summary.transactions,
              months: summary.monthsCovered,
            }),
          });
        } catch (err) {
          setStatusMessage({
            type: 'error',
            text:
              err instanceof Error ? err.message : t('errFailedLoadSampleData'),
          });
        } finally {
          setIsSeedingDemo(false);
        }
      },
      { confirm: t('loadSampleDataAction') }
    );
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('profileAndSettings')}
        subtitle={t('profileHeaderSub')}
      />

      <KeyboardShiftScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={theme.primary}
          />
        }>
        <View style={styles.container}>
          <View
            style={[
              styles.profileCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={[styles.storeBadge, { backgroundColor: theme.primaryLight }]}>
              <AppIcon name="store" size={28} color={theme.primary} />
            </View>
            <View style={styles.profileInfo}>
              <Text style={[styles.businessName, { color: theme.text }]}>
                {user?.businessName ?? t('myBusinessFallback')}
              </Text>
              <Text style={[styles.ownerName, { color: theme.textSecondary }]}>
                {t('ownerPrefix', { name: user?.name ?? t('userFallback') })}
              </Text>
              <Text style={[styles.phone, { color: theme.textSecondary }]}>
                +91 {user?.number ?? '0000000000'}
              </Text>
            </View>
            <Pressable
              onPress={() => {
                setIsEditing((prev) => !prev);
                setStatusMessage(null);
              }}
              style={({ pressed }) => [
                styles.editBtn,
                {
                  backgroundColor: isEditing
                    ? theme.giveLight
                    : theme.primaryLight,
                  opacity: pressed ? 0.8 : 1,
                },
              ]}>
              <AppIcon
                name="edit"
                size={15}
                color={isEditing ? theme.give : theme.primary}
              />
              <Text
                style={[
                  styles.editBtnText,
                  { color: isEditing ? theme.give : theme.primary },
                ]}>
                {isEditing ? t('cancel') : t('edit')}
              </Text>
            </Pressable>
          </View>

          {statusMessage ? (
            <View
              style={[
                styles.banner,
                {
                  backgroundColor:
                    statusMessage.type === 'success'
                      ? theme.getLight
                      : theme.giveLight,
                  borderColor:
                    statusMessage.type === 'success' ? theme.get : theme.give,
                },
              ]}>
              <Text
                style={[
                  styles.bannerText,
                  {
                    color:
                      statusMessage.type === 'success' ? theme.get : theme.give,
                  },
                ]}>
                {statusMessage.text}
              </Text>
            </View>
          ) : null}

          {isEditing ? (
            <View
              style={[
                styles.editCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <FormInput
                label={t('ownerNameLabel')}
                value={name}
                onChangeText={setName}
                placeholder={t('enterOwnerNamePlaceholder')}
              />
              <FormInput
                label={t('businessNameLabel')}
                value={businessName}
                onChangeText={setBusinessName}
                placeholder={t('enterBusinessNamePlaceholder')}
              />
              <PrimaryButton
                title={isSaving ? t('saving') : t('saveBusinessProfile')}
                onPress={handleSaveProfile}
                disabled={isSaving}
              />
            </View>
          ) : null}

          <View
            style={[
              styles.statsCard,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>{customers.length}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {t('customersStat')}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {suppliers.length}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {t('suppliersStat')}
              </Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {sites.length}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                {t('sitesStat')}
              </Text>
            </View>
          </View>

          <LanguagePicker />

          {/* Data Management Section */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t('dataManagement')}
            </Text>
            <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
              {t('dataManagementSub')}
            </Text>
            <View
              style={[
                styles.menuCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Pressable
                onPress={() => router.push('/data-management/export')}
                style={({ pressed }) => [
                  styles.menuRow,
                  { opacity: pressed ? 0.7 : 1 },
                ]}>
                <View style={styles.menuLeft}>
                  <AppIcon name="excel" size={20} color={theme.get} />
                  <View style={styles.menuTextBlock}>
                    <Text style={[styles.menuText, { color: theme.text }]}>
                      {t('exportReportsTitle')}
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      {t('exportReportsHint')}
                    </Text>
                  </View>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>

              <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

              <Pressable
                onPress={handleExportCompleteBackup}
                disabled={isBackingUp}
                style={({ pressed }) => [
                  styles.menuRow,
                  { opacity: isBackingUp ? 0.5 : pressed ? 0.7 : 1 },
                ]}>
                <View style={styles.menuLeft}>
                  <AppIcon name="download" size={20} color={theme.primary} />
                  <View style={styles.menuTextBlock}>
                    <Text style={[styles.menuText, { color: theme.text }]}>
                      {isBackingUp
                        ? t('creatingZipBackup')
                        : t('exportCompleteBackupTitle')}
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      {t('exportCompleteBackupHint')}
                    </Text>
                  </View>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>

              <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

              <Pressable
                onPress={() => router.push('/data-management/import')}
                style={({ pressed }) => [
                  styles.menuRow,
                  { opacity: pressed ? 0.7 : 1 },
                ]}>
                <View style={styles.menuLeft}>
                  <AppIcon name="receipt" size={20} color={theme.primary} />
                  <View style={styles.menuTextBlock}>
                    <Text style={[styles.menuText, { color: theme.text }]}>
                      {t('importCsvTitle')}
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      {t('importCsvHint')}
                    </Text>
                  </View>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>

              <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

              <Pressable
                onPress={() => router.push('/data-management/backup')}
                style={({ pressed }) => [
                  styles.menuRow,
                  { opacity: pressed ? 0.7 : 1 },
                ]}>
                <View style={styles.menuLeft}>
                  <AppIcon name="store" size={20} color={theme.warning} />
                  <View style={styles.menuTextBlock}>
                    <Text style={[styles.menuText, { color: theme.text }]}>
                      {t('restoreBackupTitle')}
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      {t('restoreBackupHint')}
                    </Text>
                  </View>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>

              <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

              <Pressable
                onPress={handleLoadSampleData}
                disabled={isSeedingDemo}
                style={({ pressed }) => [
                  styles.menuRow,
                  { opacity: isSeedingDemo ? 0.5 : pressed ? 0.7 : 1 },
                ]}>
                <View style={styles.menuLeft}>
                  <AppIcon name="chart" size={20} color={theme.primary} />
                  <View style={styles.menuTextBlock}>
                    <Text style={[styles.menuText, { color: theme.text }]}>
                      {isSeedingDemo
                        ? t('loadingSampleData')
                        : t('loadSampleDataTitle')}
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      {t('loadSampleDataHint')}
                    </Text>
                  </View>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              {t('businessTools')}
            </Text>
            <View
              style={[
                styles.menuCard,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Pressable
                onPress={() => router.push('/(tabs)/reports')}
                style={({ pressed }) => [
                  styles.menuRow,
                  { opacity: pressed ? 0.7 : 1 },
                ]}>
                <View style={styles.menuLeft}>
                  <AppIcon name="chart" size={20} color={theme.primary} />
                  <Text style={[styles.menuText, { color: theme.text }]}>
                    {t('viewBusinessReports')}
                  </Text>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>

              <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

              <Pressable
                onPress={() => router.push('/party/add')}
                style={({ pressed }) => [
                  styles.menuRow,
                  { opacity: pressed ? 0.7 : 1 },
                ]}>
                <View style={styles.menuLeft}>
                  <AppIcon name="add" size={20} color={theme.primary} />
                  <Text style={[styles.menuText, { color: theme.text }]}>
                    {t('addCustomerSupplier')}
                  </Text>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>

              <View style={[styles.menuDivider, { backgroundColor: theme.border }]} />

              <Pressable
                onPress={() => router.push('/site/add')}
                style={({ pressed }) => [
                  styles.menuRow,
                  { opacity: pressed ? 0.7 : 1 },
                ]}>
                <View style={styles.menuLeft}>
                  <AppIcon name="site" size={20} color={theme.primary} />
                  <Text style={[styles.menuText, { color: theme.text }]}>
                    {t('addBuilderSite')}
                  </Text>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>

          <PrimaryButton title={t('logout')} variant="give" onPress={handleLogout} />
        </View>
      </KeyboardShiftScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  editBtn: {
    flexShrink: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radius.full,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two + 4,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  storeBadge: {
    flexShrink: 0,
    width: 48,
    height: 48,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  businessName: {
    fontSize: 18,
    fontWeight: '700',
  },
  ownerName: {
    fontSize: 14,
  },
  phone: {
    fontSize: 13,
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
  editCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  statsCard: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
    paddingVertical: Spacing.three,
  },
  statItem: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: 4,
    gap: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
    textAlign: 'center',
  },
  statLabel: {
    fontSize: 11,
    textAlign: 'center',
  },
  divider: {
    width: 1,
    height: 32,
  },
  sectionBlock: {
    gap: 6,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  sectionSub: {
    fontSize: 12,
    marginBottom: 2,
  },
  menuCard: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    overflow: 'hidden',
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.three,
    gap: Spacing.two,
  },
  menuLeft: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuTextBlock: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  menuText: {
    fontSize: 15,
    fontWeight: '600',
  },
  menuHint: {
    fontSize: 12,
  },
  menuDivider: {
    height: 1,
  },
});
