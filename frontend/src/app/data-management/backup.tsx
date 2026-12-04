import * as DocumentPicker from 'expo-document-picker';
import { Redirect } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import {
  BackupPreviewResult,
  exportCompleteBackup,
  previewBackupZipForUser,
  restoreBackupForUser,
  RestoreBackupResult,
} from '@/services/backupService';
import { readPickedAssetBytes } from '@/services/fileSharing';
import { formatShortDate } from '@/utils/format';

export default function BackupRestoreScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { language, t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { parties, transactions, sites, siteEntries, refreshLedger } = useLedger();

  const [pickedName, setPickedName] = useState<string | null>(null);
  const [preview, setPreview] = useState<BackupPreviewResult | null>(null);
  const [restoreResult, setRestoreResult] =
    useState<RestoreBackupResult | null>(null);
  const [status, setStatus] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const handleExportZip = async () => {
    setIsBusy(true);
    setStatus(null);
    try {
      const { filename } = await exportCompleteBackup(user);
      setStatus({
        type: 'success',
        text: t('zipCreatedReadyMsg', { filename }),
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : t('errBackupExportFailed'),
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handlePickBackupZip = async () => {
    setStatus(null);
    setRestoreResult(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: ['application/zip', 'application/x-zip-compressed', '*/*'],
        copyToCacheDirectory: true,
      });

      if (picked.canceled || !picked.assets?.[0]) {
        return;
      }

      const asset = picked.assets[0];
      setIsBusy(true);
      const bytes = await readPickedAssetBytes(asset);
      const parsed = await previewBackupZipForUser(user.id, bytes);
      setPickedName(asset.name);
      setPreview(parsed);
    } catch (err) {
      setPreview(null);
      setPickedName(null);
      setStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : t('errInvalidBackupZip'),
      });
    } finally {
      setIsBusy(false);
    }
  };

  const handleConfirmRestore = async () => {
    if (!preview) return;
    setIsBusy(true);
    setStatus(null);
    try {
      const result = await restoreBackupForUser(user.id, preview);
      setRestoreResult(result);
      setPreview(null);
      setPickedName(null);
      await refreshLedger();
      setStatus({
        type: 'success',
        text: t('backupRestoredMsg'),
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : t('errRestoreRolledBack'),
      });
    } finally {
      setIsBusy(false);
    }
  };

  const previewErrorMessages = preview
    ? [
        ...preview.customers.errors.map((e) => `[${t('typeCustomers')}] ${t('rowPrefix', { num: e.rowNumber, msg: e.message })}`),
        ...preview.sites.errors.map((e) => `[${t('typeSites')}] ${t('rowPrefix', { num: e.rowNumber, msg: e.message })}`),
        ...preview.transactions.errors.map((e) => `[${t('typeTransactions')}] ${t('rowPrefix', { num: e.rowNumber, msg: e.message })}`),
        ...preview.siteEntries.errors.map((e) => `[${t('siteBillsLbl')}] ${t('rowPrefix', { num: e.rowNumber, msg: e.message })}`),
        ...preview.payments.errors.map((e) => `[${t('paymentsLbl')}] ${t('rowPrefix', { num: e.rowNumber, msg: e.message })}`),
        ...preview.products.errors.map((e) => `[${t('productsLbl')}] ${t('rowPrefix', { num: e.rowNumber, msg: e.message })}`),
      ]
    : [];

  const attachmentCount = preview
    ? Object.keys(preview.attachments ?? {}).length
    : 0;

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('backupRestoreTitle')}
        subtitle={t('backupRestoreSubtitle')}
        showBack
        fallbackHref="/(tabs)/profile"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.five) },
        ]}>
        <View style={styles.container}>
          {status ? (
            <View
              style={[
                styles.banner,
                {
                  backgroundColor:
                    status.type === 'success' ? theme.getLight : theme.giveLight,
                  borderColor:
                    status.type === 'success' ? theme.get : theme.give,
                },
              ]}>
              <Text
                style={[
                  styles.bannerText,
                  { color: status.type === 'success' ? theme.get : theme.give },
                ]}>
                {status.text}
              </Text>
            </View>
          ) : null}

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {t('exportCompleteBackupCardTitle')}
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              {t('exportCompleteBackupCardSub', {
                parties: parties.length,
                sites: sites.length,
                transactions: transactions.length,
                siteEntries: siteEntries.length,
              })}
            </Text>
            <PrimaryButton
              title={isBusy ? t('processing') : t('exportCompleteBackupZipBtn')}
              onPress={handleExportZip}
              disabled={isBusy}
            />
          </View>

          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.cardTitle, { color: theme.text }]}>
              {t('restoreBackupFromZipTitle')}
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              {t('restoreBackupFromZipSub')}
            </Text>
            <PrimaryButton
              title={
                pickedName
                  ? t('selectedPickAnother', { name: pickedName })
                  : t('selectBackupZipBtn')
              }
              variant="outline"
              onPress={handlePickBackupZip}
              disabled={isBusy}
            />
          </View>

          {restoreResult ? (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.getLight, borderColor: theme.get },
              ]}>
              <Text style={[styles.cardTitle, { color: theme.get }]}>
                {t('restoreSummaryTitle')}
              </Text>
              <Text style={[styles.statText, { color: theme.text }]}>
                {t('customersSuppliersImported', {
                  count: restoreResult.imported.customers,
                })}
              </Text>
              <Text style={[styles.statText, { color: theme.text }]}>
                {t('sitesImported', {
                  count: restoreResult.imported.sites,
                })}
              </Text>
              <Text style={[styles.statText, { color: theme.text }]}>
                {t('transactionsImported', {
                  count: restoreResult.imported.transactions,
                })}
              </Text>
              <Text style={[styles.statText, { color: theme.text }]}>
                {t('siteBillsImported', {
                  count: restoreResult.imported.siteEntries,
                })}
              </Text>
              {restoreResult.imported.payments > 0 ? (
                <Text style={[styles.statText, { color: theme.text }]}>
                  {t('paymentsImported', {
                    count: restoreResult.imported.payments,
                  })}
                </Text>
              ) : null}
              {restoreResult.imported.products > 0 ? (
                <Text style={[styles.statText, { color: theme.text }]}>
                  {t('productsImported', {
                    count: restoreResult.imported.products,
                  })}
                </Text>
              ) : null}
              <Text style={[styles.statText, { color: theme.textSecondary }]}>
                {t('duplicatesSkipped', {
                  count: restoreResult.skippedDuplicates,
                })}
              </Text>
            </View>
          ) : null}

          {preview ? (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <Text style={[styles.cardTitle, { color: theme.text }]}>
                {t('validatedBackupPreview')}
              </Text>
              <Text style={[styles.statText, { color: theme.textSecondary }]}>
                {t('sourceBusinessLabel', {
                  business: preview.manifest.businessName,
                  owner: preview.manifest.ownerName,
                })}
              </Text>
              <Text style={[styles.statText, { color: theme.textSecondary }]}>
                {t('exportedLabel', {
                  date: formatShortDate(preview.manifest.exportedAt, language),
                })}
              </Text>

              <View style={styles.previewGrid}>
                <View style={styles.gridItem}>
                  <Text style={[styles.gridNum, { color: theme.primary }]}>
                    {preview.customers.validCount}
                  </Text>
                  <Text style={[styles.gridLbl, { color: theme.textSecondary }]}>
                    {t('typeCustomers')}
                  </Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={[styles.gridNum, { color: theme.primary }]}>
                    {preview.sites.validCount}
                  </Text>
                  <Text style={[styles.gridLbl, { color: theme.textSecondary }]}>
                    {t('typeSites')}
                  </Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={[styles.gridNum, { color: theme.primary }]}>
                    {preview.transactions.validCount}
                  </Text>
                  <Text style={[styles.gridLbl, { color: theme.textSecondary }]}>
                    {t('typeTransactions')}
                  </Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={[styles.gridNum, { color: theme.primary }]}>
                    {preview.siteEntries.validCount}
                  </Text>
                  <Text style={[styles.gridLbl, { color: theme.textSecondary }]}>
                    {t('siteBillsLbl')}
                  </Text>
                </View>
              </View>

              {attachmentCount > 0 ? (
                <Text style={[styles.statText, { color: theme.primary }]}>
                  {t('attachmentsIncluded', { count: attachmentCount })}
                </Text>
              ) : null}

              <Text style={[styles.statText, { color: theme.textSecondary }]}>
                {t('duplicatesErrorsLine', {
                  dups: preview.totalSkippedDuplicates,
                  errs: preview.totalErrors,
                })}
              </Text>

              {previewErrorMessages.length > 0 ? (
                <View style={styles.errorList}>
                  {previewErrorMessages.slice(0, 5).map((msg, idx) => (
                    <Text
                      key={idx}
                      style={[styles.errorLine, { color: theme.give }]}>
                      • {msg}
                    </Text>
                  ))}
                </View>
              ) : null}

              <PrimaryButton
                title={
                  preview.totalToImport > 0
                    ? t('restoreRecordsBtn', { count: preview.totalToImport })
                    : t('allBackupRecordsExist')
                }
                onPress={handleConfirmRestore}
                disabled={isBusy || preview.totalToImport === 0}
              />
            </View>
          ) : null}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { padding: Spacing.three, paddingBottom: Spacing.five },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    gap: Spacing.three,
  },
  banner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  bannerText: { fontSize: 13, fontWeight: '600' },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.two + 4,
  },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  cardSub: { fontSize: 13, lineHeight: 19 },
  statText: { fontSize: 13, fontWeight: '600' },
  previewGrid: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 6,
  },
  gridItem: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2 },
  gridNum: { fontSize: 18, fontWeight: '800' },
  gridLbl: { fontSize: 11, textAlign: 'center' },
  errorList: { gap: 4, paddingTop: 4 },
  errorLine: { fontSize: 12, fontWeight: '500' },
});
