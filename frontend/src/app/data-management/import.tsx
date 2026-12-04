import * as DocumentPicker from 'expo-document-picker';
import { Redirect } from 'expo-router';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';
import { readPickedAssetText } from '@/services/fileSharing';
import {
  executeCsvImport,
  ImportExecutionResult,
  previewCsvForUser,
} from '@/services/importService';
import { CsvImportPreview } from '@/services/importValidation';
import { CsvEntityType } from '@/types/khatabook';

export default function ImportCsvScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const { refreshLedger } = useLedger();

  const typeOptions: { key: CsvEntityType | 'auto'; label: string }[] = [
    { key: 'auto', label: t('typeAutoDetect') },
    { key: 'customers', label: t('typeCustomers') },
    { key: 'transactions', label: t('typeTransactions') },
    { key: 'sites', label: t('typeSites') },
    { key: 'site_entries', label: t('typeSiteEntries') },
    { key: 'payments', label: t('typePayments') },
    { key: 'products', label: t('typeProducts') },
  ];

  const [selectedType, setSelectedType] = useState<CsvEntityType | 'auto'>('auto');
  const [pickedFileName, setPickedFileName] = useState<string | null>(null);
  const [rawCsvText, setRawCsvText] = useState<string | null>(null);
  const [preview, setPreview] = useState<CsvImportPreview | null>(null);
  const [result, setResult] = useState<ImportExecutionResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const runPreview = async (
    csvText: string,
    mode: CsvEntityType | 'auto'
  ) => {
    const nextPreview = await previewCsvForUser({
      userId: user.id,
      csvText,
      forcedType: mode === 'auto' ? undefined : mode,
    });
    setPreview(nextPreview);
    setResult(null);
  };

  const handlePickCsv = async () => {
    setError(null);
    setResult(null);
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: [
          'text/csv',
          'text/comma-separated-values',
          'application/csv',
          '*/*',
        ],
        copyToCacheDirectory: true,
      });

      if (picked.canceled || !picked.assets?.[0]) {
        return;
      }

      const asset = picked.assets[0];
      const lowerName = (asset.name ?? '').toLowerCase();
      if (
        lowerName &&
        !lowerName.endsWith('.csv') &&
        !lowerName.endsWith('.txt') &&
        /\.[a-z0-9]{2,5}$/i.test(lowerName)
      ) {
        setError(
          t('errUnsupportedCsvFile', { name: asset.name ?? '' })
        );
        return;
      }

      setIsBusy(true);
      const csvText = await readPickedAssetText(asset);
      setPickedFileName(asset.name);
      setRawCsvText(csvText);
      await runPreview(csvText, selectedType);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errCouldNotReadCsv')
      );
    } finally {
      setIsBusy(false);
    }
  };

  const handleChangeType = async (nextType: CsvEntityType | 'auto') => {
    setSelectedType(nextType);
    setError(null);
    if (rawCsvText) {
      try {
        await runPreview(rawCsvText, nextType);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : t('errValidateCsvType')
        );
      }
    }
  };

  const handleConfirmImport = async () => {
    if (!preview) return;
    setIsBusy(true);
    setError(null);
    try {
      const summary = await executeCsvImport(user.id, preview);
      setResult(summary);
      setPreview(null);
      await refreshLedger();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : t('errImportRolledBack')
      );
    } finally {
      setIsBusy(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('importCsvTitle')}
        subtitle={t('importCsvSubtitle')}
        showBack
        fallbackHref="/(tabs)/profile"
      />

      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.five) },
        ]}>
        <View style={styles.container}>
          <View
            style={[
              styles.card,
              { backgroundColor: theme.surface, borderColor: theme.border },
            ]}>
            <Text style={[styles.label, { color: theme.text }]}>
              {t('csvTypeStep')}
            </Text>
            <View style={styles.chipRow}>
              {typeOptions.map((opt) => {
                const active = selectedType === opt.key;
                return (
                  <Pressable
                    key={opt.key}
                    onPress={() => handleChangeType(opt.key)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? theme.primaryLight
                          : theme.background,
                        borderColor: active ? theme.primary : theme.border,
                      },
                    ]}>
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? theme.primary : theme.textSecondary },
                      ]}>
                      {opt.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <PrimaryButton
              title={
                isBusy
                  ? t('readingFile')
                  : pickedFileName
                    ? t('selectedChooseAnother', { name: pickedFileName })
                    : t('selectCsvFileStep')
              }
              onPress={handlePickCsv}
              disabled={isBusy}
            />
          </View>

          {error ? (
            <View
              style={[
                styles.banner,
                { backgroundColor: theme.giveLight, borderColor: theme.give },
              ]}>
              <Text style={[styles.bannerText, { color: theme.give }]}>{error}</Text>
            </View>
          ) : null}

          {result ? (
            <View
              style={[
                styles.card,
                { backgroundColor: theme.getLight, borderColor: theme.get },
              ]}>
              <Text style={[styles.cardTitle, { color: theme.get }]}>
                {t('csvImportSummary')}
              </Text>
              <Text style={[styles.statLine, { color: theme.text }]}>
                {t('successfullyImported', { count: result.imported })}
              </Text>
              {result.autoCreatedParties > 0 ? (
                <Text style={[styles.statLine, { color: theme.text }]}>
                  {t('linkedPartiesCreated', { count: result.autoCreatedParties })}
                </Text>
              ) : null}
              <Text style={[styles.statLine, { color: theme.textSecondary }]}>
                {t('skippedDuplicates', { count: result.skippedDuplicates })}
              </Text>
              <Text style={[styles.statLine, { color: theme.textSecondary }]}>
                {t('failedValidationErrors', { count: result.errorCount })}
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
                {t('previewTitle', { type: preview.entityType.toUpperCase() })}
              </Text>

              <View style={styles.summaryRow}>
                <View style={styles.summaryCell}>
                  <Text style={[styles.cellNum, { color: theme.text }]}>
                    {preview.totalRows}
                  </Text>
                  <Text style={[styles.cellLbl, { color: theme.textSecondary }]}>
                    {t('totalRowsLbl')}
                  </Text>
                </View>
                <View style={styles.summaryCell}>
                  <Text style={[styles.cellNum, { color: theme.get }]}>
                    {preview.validCount}
                  </Text>
                  <Text style={[styles.cellLbl, { color: theme.textSecondary }]}>
                    {t('readyLbl')}
                  </Text>
                </View>
                <View style={styles.summaryCell}>
                  <Text style={[styles.cellNum, { color: theme.warning }]}>
                    {preview.duplicateCount}
                  </Text>
                  <Text style={[styles.cellLbl, { color: theme.textSecondary }]}>
                    {t('duplicatesLbl')}
                  </Text>
                </View>
                <View style={styles.summaryCell}>
                  <Text style={[styles.cellNum, { color: theme.give }]}>
                    {preview.errorCount}
                  </Text>
                  <Text style={[styles.cellLbl, { color: theme.textSecondary }]}>
                    {t('errorsLbl')}
                  </Text>
                </View>
              </View>

              {preview.autoCreateParties.length > 0 ? (
                <Text style={[styles.noteInfo, { color: theme.primary }]}>
                  {t('autoCreatePartiesNote', {
                    count: preview.autoCreateParties.length,
                  })}
                </Text>
              ) : null}

              {preview.sampleLabels.length > 0 ? (
                <View style={styles.sampleBox}>
                  <Text style={[styles.subTitle, { color: theme.text }]}>
                    {t('sampleRecordsTitle')}
                  </Text>
                  {preview.sampleLabels.map((lbl, idx) => (
                    <Text
                      key={idx}
                      style={[styles.sampleItem, { color: theme.textSecondary }]}>
                      • {lbl}
                    </Text>
                  ))}
                </View>
              ) : null}

              {preview.errors.length > 0 ? (
                <View style={styles.sampleBox}>
                  <Text style={[styles.subTitle, { color: theme.give }]}>
                    {t('validationErrorsTitle', {
                      count: Math.min(5, preview.errors.length),
                    })}
                  </Text>
                  {preview.errors.slice(0, 5).map((errItem, idx) => (
                    <Text
                      key={idx}
                      style={[styles.sampleItem, { color: theme.give }]}>
                      {t('rowPrefix', {
                        num: errItem.rowNumber,
                        msg: errItem.message,
                      })}
                    </Text>
                  ))}
                </View>
              ) : null}

              <PrimaryButton
                title={
                  preview.validCount > 0
                    ? t('importValidRecordsBtn', { count: preview.validCount })
                    : t('nothingNewToImport')
                }
                onPress={handleConfirmImport}
                disabled={isBusy || preview.validCount === 0}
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
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
    gap: Spacing.three,
  },
  label: { fontSize: 14, fontWeight: '700' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: {
    borderWidth: 1,
    borderRadius: Radius.full,
    paddingHorizontal: 12,
    paddingVertical: 7,
  },
  chipText: { fontSize: 13, fontWeight: '600' },
  banner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    padding: 12,
  },
  bannerText: { fontSize: 13, fontWeight: '600' },
  cardTitle: { fontSize: 16, fontWeight: '700' },
  statLine: { fontSize: 14, fontWeight: '600' },
  summaryRow: { flexDirection: 'row', gap: 8 },
  summaryCell: { flex: 1, minWidth: 0, alignItems: 'center', gap: 2 },
  cellNum: { fontSize: 18, fontWeight: '800' },
  cellLbl: { fontSize: 11, textAlign: 'center' },
  noteInfo: { fontSize: 12, fontWeight: '600', lineHeight: 18 },
  sampleBox: { gap: 4 },
  subTitle: { fontSize: 13, fontWeight: '700' },
  sampleItem: { fontSize: 12 },
});
