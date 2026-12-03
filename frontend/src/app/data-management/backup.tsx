import * as DocumentPicker from 'expo-document-picker';
import { Redirect } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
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
  const { user, isAuthenticated } = useAuth();
  const { parties, transactions, cashbookEntries, products, refreshLedger } =
    useLedger();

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
        text: `ZIP backup created & ready to share (${filename}). Passwords and secrets are excluded.`,
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text: err instanceof Error ? err.message : 'Backup export failed.',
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
      setStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Invalid or corrupted backup ZIP.',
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
      await refreshLedger();
      setStatus({
        type: 'success',
        text: 'Backup restored atomically into SQLite.',
      });
    } catch (err) {
      setStatus({
        type: 'error',
        text:
          err instanceof Error
            ? err.message
            : 'Restore failed and was rolled back cleanly.',
      });
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title="Backup & Restore"
        subtitle="ZIP archive with CSVs & manifest (no passwords)"
        showBack
        fallbackHref="/(tabs)/profile"
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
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
              Export Complete Account Backup
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              Packages {parties.length} customers/suppliers, {transactions.length}{' '}
              transactions, {cashbookEntries.length} payments, and {products.length}{' '}
              products into a single ZIP file with manifest.json.
            </Text>
            <PrimaryButton
              title={isBusy ? 'Processing...' : 'Export Complete Backup (.zip)'}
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
              Restore Backup from ZIP
            </Text>
            <Text style={[styles.cardSub, { color: theme.textSecondary }]}>
              Select a MyKhata ZIP backup from Downloads, WhatsApp, or device storage. Validation runs before restoring inside an atomic SQLite transaction.
            </Text>
            <PrimaryButton
              title={
                pickedName
                  ? `Selected: ${pickedName} (Pick Another)`
                  : 'Select Backup ZIP File'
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
                Restore Summary
              </Text>
              <Text style={[styles.statText, { color: theme.text }]}>
                Customers/Suppliers imported: {restoreResult.imported.customers}
              </Text>
              <Text style={[styles.statText, { color: theme.text }]}>
                Transactions imported: {restoreResult.imported.transactions}
              </Text>
              <Text style={[styles.statText, { color: theme.text }]}>
                Payments imported: {restoreResult.imported.payments}
              </Text>
              <Text style={[styles.statText, { color: theme.text }]}>
                Products imported: {restoreResult.imported.products}
              </Text>
              <Text style={[styles.statText, { color: theme.textSecondary }]}>
                Duplicates skipped: {restoreResult.skippedDuplicates}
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
                Validated Backup Preview
              </Text>
              <Text style={[styles.statText, { color: theme.textSecondary }]}>
                Source Business: {preview.manifest.businessName} (
                {preview.manifest.ownerName})
              </Text>
              <Text style={[styles.statText, { color: theme.textSecondary }]}>
                Exported: {formatShortDate(preview.manifest.exportedAt)}
              </Text>

              <View style={styles.previewGrid}>
                <View style={styles.gridItem}>
                  <Text style={[styles.gridNum, { color: theme.primary }]}>
                    {preview.customers.validCount}
                  </Text>
                  <Text style={[styles.gridLbl, { color: theme.textSecondary }]}>
                    Customers
                  </Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={[styles.gridNum, { color: theme.primary }]}>
                    {preview.transactions.validCount}
                  </Text>
                  <Text style={[styles.gridLbl, { color: theme.textSecondary }]}>
                    Transactions
                  </Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={[styles.gridNum, { color: theme.primary }]}>
                    {preview.payments.validCount}
                  </Text>
                  <Text style={[styles.gridLbl, { color: theme.textSecondary }]}>
                    Payments
                  </Text>
                </View>
                <View style={styles.gridItem}>
                  <Text style={[styles.gridNum, { color: theme.primary }]}>
                    {preview.products.validCount}
                  </Text>
                  <Text style={[styles.gridLbl, { color: theme.textSecondary }]}>
                    Products
                  </Text>
                </View>
              </View>

              <Text style={[styles.statText, { color: theme.textSecondary }]}>
                Duplicates to skip: {preview.totalSkippedDuplicates} • Validation errors:{' '}
                {preview.totalErrors}
              </Text>

              <PrimaryButton
                title={
                  preview.totalToImport > 0
                    ? `Restore ${preview.totalToImport} Record(s)`
                    : 'All Backup Records Already Exist'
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
  gridItem: { flex: 1, alignItems: 'center', gap: 2 },
  gridNum: { fontSize: 18, fontWeight: '800' },
  gridLbl: { fontSize: 11 },
});
