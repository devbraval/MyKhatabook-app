import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '@/components/khatabook/ScreenHeader';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useLedger } from '@/context/LedgerContext';
import { sitesRepo } from '@/db/repositories';
import { useTheme } from '@/hooks/use-theme';

export default function AddSiteScreen() {
  const theme = useTheme();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const params = useLocalSearchParams<{ siteId?: string }>();
  const { user, isAuthenticated } = useAuth();
  const { getSiteById, refreshLedger } = useLedger();

  const editingSite = params.siteId ? getSiteById(params.siteId) : undefined;
  const isEditing = Boolean(editingSite);

  const [siteName, setSiteName] = useState(editingSite?.name ?? '');
  const [location, setLocation] = useState(editingSite?.location ?? '');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  if (!isAuthenticated || !user) {
    return <Redirect href="/(auth)/login" />;
  }

  const handleSave = async () => {
    if (!siteName.trim()) {
      setError(t('errNameOfSiteRequired'));
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      if (isEditing && editingSite) {
        await sitesRepo.updateSite(user.id, editingSite.id, {
          name: siteName.trim(),
          location: location.trim(),
        });
        await refreshLedger();
        if (router.canGoBack()) {
          router.back();
        } else {
          router.replace('/(tabs)/sites');
        }
        return;
      }

      await sitesRepo.createSite(user.id, {
        name: siteName.trim(),
        location: location.trim(),
      });

      await refreshLedger();
      if (router.canGoBack()) {
        router.back();
      } else {
        router.replace('/(tabs)/sites');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errUnableSaveSite'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <View style={[styles.screen, { backgroundColor: theme.background }]}>
      <ScreenHeader
        title={t('sitesTitle')}
        subtitle={isEditing ? t('updateSiteDetails') : t('addNewBuilderSite')}
        showBack
        fallbackHref="/(tabs)/sites"
      />

      <KeyboardShiftScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: Math.max(insets.bottom, Spacing.five) },
        ]}>
        <View
          style={[
            styles.card,
            { backgroundColor: theme.surface, borderColor: theme.border },
          ]}>
          <FormInput
            label={t('nameOfSite')}
            placeholder={t('nameOfSitePlaceholder')}
            value={siteName}
            onChangeText={setSiteName}
            autoFocus
          />

          <FormInput
            label={t('locationOptional')}
            placeholder={t('locationPlaceholder')}
            value={location}
            onChangeText={setLocation}
          />

          {error ? (
            <Text style={[styles.error, { color: theme.give }]}>{error}</Text>
          ) : null}

          <PrimaryButton
            title={
              isSubmitting
                ? t('saving')
                : isEditing
                  ? t('saveChanges')
                  : t('saveSite')
            }
            onPress={handleSave}
            disabled={isSubmitting}
          />
        </View>
      </KeyboardShiftScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: {
    flexGrow: 1,
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  card: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  error: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: Spacing.two,
  },
});
