import React, { useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { CustomerDropdown } from '@/components/khatabook/CustomerDropdown';
import { SiteDropdown } from '@/components/khatabook/SiteDropdown';
import { AppIcon } from '@/components/ui/AppIcon';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';
import { exportReportFile } from '@/services/exportService';
import {
  ExportPeriod,
  Party,
  PartyReportMode,
  ReportFilterSpec,
  Site,
  SiteReportSubFilter,
} from '@/types/khatabook';

type ReportGeneratorModalProps =
  | {
      visible: boolean;
      mode: 'party';
      party: Party;
      sites: Site[];
      onClose: () => void;
      onExported?: (filename: string) => void;
      onError?: (message: string) => void;
    }
  | {
      visible: boolean;
      mode: 'site';
      site: Site;
      customers: Party[];
      suppliers: Party[];
      onClose: () => void;
      onExported?: (filename: string) => void;
      onError?: (message: string) => void;
    };

/** Two-step report modal shared by Customer, Supplier, and Builder Site detail screens. */
export function ReportGeneratorModal(props: ReportGeneratorModalProps) {
  const { visible, mode, onClose, onExported, onError } = props;
  const theme = useTheme();
  const { t } = useLanguage();
  const { user } = useAuth();

  const [step, setStep] = useState<'choose_scope' | 'choose_period'>('choose_scope');
  const [partyReportMode, setPartyReportMode] = useState<PartyReportMode>('overall');
  const [selectedPartySiteId, setSelectedPartySiteId] = useState('');
  const [siteSubFilter, setSiteSubFilter] = useState<SiteReportSubFilter>('all');
  const [selectedSubPartyId, setSelectedSubPartyId] = useState('');
  const [selectedPeriod, setSelectedPeriod] = useState<ExportPeriod>('all');
  const [stepError, setStepError] = useState('');
  const [exportingFormat, setExportingFormat] = useState<'pdf' | 'csv' | null>(null);

  useEffect(() => {
    if (visible) {
      setStep('choose_scope');
      setPartyReportMode('overall');
      setSelectedPartySiteId('');
      setSiteSubFilter('all');
      setSelectedSubPartyId('');
      setSelectedPeriod('all');
      setStepError('');
      setExportingFormat(null);
    }
  }, [visible]);

  const periods: { key: ExportPeriod; label: string }[] = [
    { key: 'today', label: t('periodToday') },
    { key: 'weekly', label: t('periodWeekly') },
    { key: 'monthly', label: t('periodMonthly') },
    { key: 'yearly', label: t('periodYearly') },
    { key: 'all', label: t('periodAllTime') },
  ];

  const handleProceedToPeriod = () => {
    setStepError('');
    if (mode === 'site') {
      if (siteSubFilter === 'customer' && !selectedSubPartyId) {
        setStepError(t('selectCustomerForReport'));
        return;
      }
      if (siteSubFilter === 'supplier' && !selectedSubPartyId) {
        setStepError(t('selectSupplierForReport'));
        return;
      }
    }
    setStep('choose_period');
  };

  const buildFilterSpec = (): ReportFilterSpec => {
    if (mode === 'party') {
      const party = props.party;
      return {
        scope: party.type === 'supplier' ? 'supplier' : 'customer',
        partyId: party.id,
        reportMode: partyReportMode,
        ...(partyReportMode === 'site_wise' && selectedPartySiteId
          ? { siteId: selectedPartySiteId }
          : {}),
      };
    }

    return {
      scope: 'site',
      siteId: props.site.id,
      siteSubFilter,
      ...(siteSubFilter !== 'all' && selectedSubPartyId
        ? { partyId: selectedSubPartyId }
        : {}),
    };
  };

  const handleExport = async (format: 'pdf' | 'csv') => {
    if (!user) return;
    setExportingFormat(format);
    try {
      const { filename } = await exportReportFile(
        user,
        format,
        selectedPeriod,
        buildFilterSpec()
      );
      onClose();
      onExported?.(filename);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : t('errExportReport', { format: format.toUpperCase() });
      onClose();
      onError?.(msg);
    } finally {
      setExportingFormat(null);
    }
  };

  const subjectName = mode === 'party' ? props.party.name : props.site.name;

  const getSelectionSubtitle = () => {
    if (mode === 'party') {
      if (partyReportMode === 'overall') {
        return `${subjectName} • ${t('overallReportTitle')}`;
      }
      const chosenSite = selectedPartySiteId
        ? props.sites.find((s) => s.id === selectedPartySiteId)?.name
        : t('allSitesOption');
      return `${subjectName} • ${t('siteWiseReportTitle')} (${chosenSite ?? t('allSitesOption')})`;
    }

    if (siteSubFilter === 'all') {
      return `${subjectName} • ${t('siteAllTransactionsTitle')}`;
    }
    const pool = siteSubFilter === 'customer' ? props.customers : props.suppliers;
    const picked = pool.find((p) => p.id === selectedSubPartyId);
    const kindLabel =
      siteSubFilter === 'customer'
        ? t('particularCustomerTitle')
        : t('particularSupplierTitle');
    return `${subjectName} • ${kindLabel}${picked ? ` (${picked.name})` : ''}`;
  };

  const partyOptions: {
    key: PartyReportMode;
    title: string;
    desc: string;
  }[] = [
    {
      key: 'overall',
      title: t('overallReportTitle'),
      desc: t('overallReportDesc'),
    },
    {
      key: 'site_wise',
      title: t('siteWiseReportTitle'),
      desc: t('siteWiseReportDesc'),
    },
  ];

  const siteOptions: {
    key: SiteReportSubFilter;
    title: string;
    desc: string;
  }[] = [
    {
      key: 'all',
      title: t('siteAllTransactionsTitle'),
      desc: t('siteAllTransactionsDesc'),
    },
    {
      key: 'customer',
      title: t('particularCustomerTitle'),
      desc: t('particularCustomerDesc'),
    },
    {
      key: 'supplier',
      title: t('particularSupplierTitle'),
      desc: t('particularSupplierDesc'),
    },
  ];

  return (
    <Modal
      visible={visible}
      transparent
      statusBarTranslucent
      animationType="fade"
      onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}
          onPress={() => {}}>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            <Text style={[styles.title, { color: theme.text }]}>
              {t('generateReport')}
            </Text>

            {step === 'choose_scope' ? (
              <>
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  {subjectName} • {t('chooseReportTypeSub')}
                </Text>

                {mode === 'party' ? (
                  <View style={styles.optionList}>
                    {partyOptions.map((opt) => {
                      const active = partyReportMode === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => {
                            setPartyReportMode(opt.key);
                            if (opt.key === 'overall') setSelectedPartySiteId('');
                          }}
                          style={[
                            styles.optionCard,
                            {
                              backgroundColor: active
                                ? theme.primaryLight
                                : theme.backgroundElement,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          <View
                            style={[
                              styles.radioOuter,
                              {
                                borderColor: active
                                  ? theme.primary
                                  : theme.textSecondary,
                              },
                            ]}>
                            {active ? (
                              <View
                                style={[
                                  styles.radioInner,
                                  { backgroundColor: theme.primary },
                                ]}
                              />
                            ) : null}
                          </View>
                          <View style={styles.optionBody}>
                            <Text
                              style={[
                                styles.optionTitle,
                                { color: active ? theme.primary : theme.text },
                              ]}>
                              {opt.title}
                            </Text>
                            <Text
                              style={[
                                styles.optionDesc,
                                { color: theme.textSecondary },
                              ]}>
                              {opt.desc}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}

                    {partyReportMode === 'site_wise' ? (
                      <View style={styles.dropdownWrap}>
                        <SiteDropdown
                          label={t('sitesDropdownLabel')}
                          sites={props.sites}
                          selectedSiteId={selectedPartySiteId}
                          allowClear
                          placeholder={t('allSitesOption')}
                          onSelect={setSelectedPartySiteId}
                        />
                      </View>
                    ) : null}
                  </View>
                ) : (
                  <View style={styles.optionList}>
                    {siteOptions.map((opt) => {
                      const active = siteSubFilter === opt.key;
                      return (
                        <Pressable
                          key={opt.key}
                          onPress={() => {
                            setSiteSubFilter(opt.key);
                            setSelectedSubPartyId('');
                            setStepError('');
                          }}
                          style={[
                            styles.optionCard,
                            {
                              backgroundColor: active
                                ? theme.primaryLight
                                : theme.backgroundElement,
                              borderColor: active ? theme.primary : theme.border,
                            },
                          ]}>
                          <View
                            style={[
                              styles.radioOuter,
                              {
                                borderColor: active
                                  ? theme.primary
                                  : theme.textSecondary,
                              },
                            ]}>
                            {active ? (
                              <View
                                style={[
                                  styles.radioInner,
                                  { backgroundColor: theme.primary },
                                ]}
                              />
                            ) : null}
                          </View>
                          <View style={styles.optionBody}>
                            <Text
                              style={[
                                styles.optionTitle,
                                { color: active ? theme.primary : theme.text },
                              ]}>
                              {opt.title}
                            </Text>
                            <Text
                              style={[
                                styles.optionDesc,
                                { color: theme.textSecondary },
                              ]}>
                              {opt.desc}
                            </Text>
                          </View>
                        </Pressable>
                      );
                    })}

                    {siteSubFilter === 'customer' ? (
                      <View style={styles.dropdownWrap}>
                        <CustomerDropdown
                          label={t('selectCustomerLabel')}
                          partyType="customer"
                          customers={props.customers}
                          selectedCustomerId={selectedSubPartyId}
                          onSelect={(val) => {
                            setSelectedSubPartyId(val);
                            setStepError('');
                          }}
                        />
                      </View>
                    ) : null}

                    {siteSubFilter === 'supplier' ? (
                      <View style={styles.dropdownWrap}>
                        <CustomerDropdown
                          label={t('selectSupplierLabel')}
                          partyType="supplier"
                          customers={props.suppliers}
                          selectedCustomerId={selectedSubPartyId}
                          onSelect={(val) => {
                            setSelectedSubPartyId(val);
                            setStepError('');
                          }}
                        />
                      </View>
                    ) : null}
                  </View>
                )}

                {stepError ? (
                  <Text style={[styles.errorText, { color: theme.give }]}>
                    {stepError}
                  </Text>
                ) : null}

                <View style={styles.footerRow}>
                  <PrimaryButton
                    title={t('cancel')}
                    variant="outline"
                    style={styles.halfBtn}
                    onPress={onClose}
                  />
                  <PrimaryButton
                    title={mode === 'party' ? t('selectBtn') : t('nextBtn')}
                    style={styles.halfBtn}
                    onPress={handleProceedToPeriod}
                  />
                </View>
              </>
            ) : (
              <>
                <Text style={[styles.sub, { color: theme.textSecondary }]}>
                  {getSelectionSubtitle()} • {t('selectTimeRangeSub')}
                </Text>

                <View style={styles.chipWrap}>
                  {periods.map((p) => {
                    const active = selectedPeriod === p.key;
                    return (
                      <Pressable
                        key={p.key}
                        onPress={() => setSelectedPeriod(p.key)}
                        style={[
                          styles.chip,
                          {
                            backgroundColor: active
                              ? theme.primary
                              : theme.backgroundElement,
                          },
                        ]}>
                        <Text
                          style={[
                            styles.chipText,
                            {
                              color: active
                                ? theme.primaryText
                                : theme.textSecondary,
                            },
                          ]}>
                          {p.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.reportBtns}>
                  <Pressable
                    onPress={() => handleExport('pdf')}
                    disabled={exportingFormat !== null}
                    style={({ pressed }) => [
                      styles.exportBtn,
                      {
                        backgroundColor: theme.giveLight,
                        borderColor: theme.give,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}>
                    <AppIcon name="pdf" size={18} color={theme.give} />
                    <Text style={[styles.exportBtnText, { color: theme.give }]}>
                      {exportingFormat === 'pdf'
                        ? t('generating')
                        : t('exportPdfBtn')}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => handleExport('csv')}
                    disabled={exportingFormat !== null}
                    style={({ pressed }) => [
                      styles.exportBtn,
                      {
                        backgroundColor: theme.getLight,
                        borderColor: theme.get,
                        opacity: pressed ? 0.8 : 1,
                      },
                    ]}>
                    <AppIcon name="excel" size={18} color={theme.get} />
                    <Text style={[styles.exportBtnText, { color: theme.get }]}>
                      {exportingFormat === 'csv'
                        ? t('generating')
                        : t('exportCsvBtn')}
                    </Text>
                  </Pressable>
                </View>

                <View style={styles.footerRow}>
                  <PrimaryButton
                    title={t('backBtn')}
                    variant="outline"
                    style={styles.halfBtn}
                    onPress={() => setStep('choose_scope')}
                  />
                  <PrimaryButton
                    title={t('cancel')}
                    variant="outline"
                    style={styles.halfBtn}
                    onPress={onClose}
                  />
                </View>
              </>
            )}
          </ScrollView>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: Spacing.three,
  },
  card: {
    width: '100%',
    maxWidth: 440,
    maxHeight: '88%',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 4,
  },
  sub: {
    fontSize: 13,
    lineHeight: 18,
    marginBottom: Spacing.two + 4,
  },
  optionList: {
    gap: 10,
    marginBottom: Spacing.three,
  },
  optionCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    borderWidth: 1.5,
    borderRadius: Radius.md,
    padding: Spacing.two + 4,
  },
  radioOuter: {
    width: 20,
    height: 20,
    borderRadius: Radius.full,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  radioInner: {
    width: 10,
    height: 10,
    borderRadius: Radius.full,
  },
  optionBody: {
    flex: 1,
    gap: 2,
  },
  optionTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  optionDesc: {
    fontSize: 12,
    lineHeight: 17,
  },
  subChipSection: {
    paddingTop: 2,
  },
  dropdownWrap: {
    paddingTop: 4,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: Spacing.three,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.full,
  },
  chipText: {
    fontSize: 13,
    fontWeight: '600',
  },
  reportBtns: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: Spacing.two + 4,
  },
  exportBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingVertical: 12,
    paddingHorizontal: 8,
  },
  exportBtnText: {
    fontSize: 13,
    fontWeight: '700',
  },
  errorText: {
    fontSize: 13,
    fontWeight: '600',
    marginBottom: Spacing.two,
  },
  footerRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 4,
  },
  halfBtn: {
    flex: 1,
  },
});
