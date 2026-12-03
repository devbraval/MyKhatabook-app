import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useState } from 'react';
import {
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { AppIcon } from '@/components/ui/AppIcon';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import { exportCompleteBackup } from '@/services/backupService';

export default function ProfileScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { user, refreshProfile, updateProfile, logout } = useAuth();
  const { parties, transactions, cashbookEntries, refreshLedger } =
    useLedger();

  const [isEditing, setIsEditing] = useState(false);
  const [name, setName] = useState(user?.name ?? '');
  const [businessName, setBusinessName] = useState(user?.businessName ?? '');
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isBackingUp, setIsBackingUp] = useState(false);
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
        text: 'Owner name and business name are required.',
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
        text: 'Business profile saved offline.',
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Failed to update profile.',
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
        text: `Complete ZIP backup ready (${filename}).`,
      });
    } catch (err) {
      setStatusMessage({
        type: 'error',
        text:
          err instanceof Error ? err.message : 'Failed to create ZIP backup.',
      });
    } finally {
      setIsBackingUp(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    router.replace('/(auth)/login');
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Profile & Settings"
        subtitle="Offline SQLite storage • Data Management"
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
                {user?.businessName ?? 'My Business'}
              </Text>
              <Text style={[styles.ownerName, { color: theme.textSecondary }]}>
                Owner: {user?.name ?? 'User'}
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
                {isEditing ? 'Cancel' : 'Edit'}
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
                label="Owner Name"
                value={name}
                onChangeText={setName}
                placeholder="Enter owner name"
              />
              <FormInput
                label="Business Name"
                value={businessName}
                onChangeText={setBusinessName}
                placeholder="Enter business name"
              />
              <PrimaryButton
                title={isSaving ? 'Saving...' : 'Save Business Profile'}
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
              <Text style={[styles.statValue, { color: theme.text }]}>{parties.length}</Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Parties</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {transactions.length}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Entries</Text>
            </View>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <View style={styles.statItem}>
              <Text style={[styles.statValue, { color: theme.text }]}>
                {cashbookEntries.length}
              </Text>
              <Text style={[styles.statLabel, { color: theme.textSecondary }]}>Cashbook</Text>
            </View>
          </View>

          {/* Data Management Section */}
          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Data Management
            </Text>
            <Text style={[styles.sectionSub, { color: theme.textSecondary }]}>
              Offline SQLite export, WhatsApp CSV sharing, and full ZIP backup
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
                      Export Reports
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      Share Customers, Transactions & Cashbook CSV via WhatsApp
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
                        ? 'Creating ZIP Backup...'
                        : 'Export Complete Backup'}
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      Save or share full account ZIP (manifest + all CSVs, no passwords)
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
                      Import CSV
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      Preview, validate & transfer CSV from Downloads or WhatsApp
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
                      Restore Backup
                    </Text>
                    <Text style={[styles.menuHint, { color: theme.textSecondary }]}>
                      Validate & restore a ZIP backup into this account safely
                    </Text>
                  </View>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>

          <View style={styles.sectionBlock}>
            <Text style={[styles.sectionTitle, { color: theme.text }]}>
              Business Tools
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
                    View Business Reports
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
                    Add Customer / Supplier
                  </Text>
                </View>
                <AppIcon name="chevronRight" size={18} color={theme.textSecondary} />
              </Pressable>
            </View>
          </View>

          <PrimaryButton title="Logout" variant="give" onPress={handleLogout} />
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  editBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  storeBadge: {
    width: 56,
    height: 56,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileInfo: {
    flex: 1,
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
    alignItems: 'center',
    gap: 2,
  },
  statValue: {
    fontSize: 18,
    fontWeight: '700',
  },
  statLabel: {
    fontSize: 11,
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
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  menuTextBlock: {
    flex: 1,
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
