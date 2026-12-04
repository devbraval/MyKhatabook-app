import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LanguagePicker } from '@/components/khatabook/LanguagePicker';
import { AppIcon } from '@/components/ui/AppIcon';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';

export default function LoginScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { login, loginDemo } = useAuth();
  const { t } = useLanguage();

  const [number, setNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDemoLoading, setIsDemoLoading] = useState(false);

  const handleLogin = async () => {
    const cleanedNumber = number.replace(/\D/g, '');
    if (cleanedNumber.length < 10) {
      setError(t('errValidPhone'));
      return;
    }
    if (password.trim().length < 4) {
      setError(t('errPasswordMin'));
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await login({ number: cleanedNumber, password });
      router.replace('/(tabs)/parties');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errUnableSignIn'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDemoLogin = async () => {
    setIsDemoLoading(true);
    setError('');
    try {
      await loginDemo();
      router.replace('/(tabs)/parties');
    } catch (err) {
      setError(err instanceof Error ? err.message : t('errFailedLoadSampleData'));
    } finally {
      setIsDemoLoading(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardShiftScrollView
        contentContainerStyle={styles.scrollContent}>
          <View style={styles.container}>
            <View style={styles.langRow}>
              <LanguagePicker compact />
            </View>

            <View style={styles.brandHeader}>
              <View style={[styles.logoBox, { backgroundColor: theme.primaryLight }]}>
                <AppIcon name="cashbook" size={28} color={theme.primary} />
              </View>
              <Text style={[styles.brandName, { color: theme.primary }]}>
                {t('appName')}
              </Text>
            </View>

            <Text style={[styles.title, { color: theme.text }]}>
              {t('welcomeBack')}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {t('signInSubtitle')}
            </Text>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <FormInput
                label={t('mobileNumber')}
                prefix="+91"
                placeholder={t('enter10Digit')}
                value={number}
                onChangeText={setNumber}
                keyboardType="phone-pad"
                maxLength={10}
              />

              <FormInput
                label={t('password')}
                placeholder={t('enterPassword')}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              {error ? <Text style={[styles.errorText, { color: theme.give }]}>{error}</Text> : null}

              <PrimaryButton
                title={isSubmitting ? t('signingIn') : t('loginToKhata')}
                onPress={handleLogin}
                disabled={isSubmitting || isDemoLoading}
              />

              <PrimaryButton
                title={isDemoLoading ? t('signingInDemo') : t('tryDemoAccount')}
                variant="outline"
                onPress={handleDemoLogin}
                disabled={isSubmitting || isDemoLoading}
                style={styles.demoBtn}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: theme.textSecondary }]}>
                {t('newToMyKhata')}
              </Text>
              <Link href="/(auth)/register" asChild>
                <Pressable>
                  <Text style={[styles.footerLink, { color: theme.primary }]}>
                    {t('createBusinessAccount')}
                  </Text>
                </Pressable>
              </Link>
            </View>
          </View>
      </KeyboardShiftScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: Spacing.three,
    paddingBottom: Spacing.five,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth / 1.5,
    alignSelf: 'center',
  },
  langRow: {
    marginBottom: Spacing.three,
  },
  brandHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: Spacing.four,
  },
  logoBox: {
    width: 46,
    height: 46,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandName: {
    fontSize: 22,
    fontWeight: '800',
  },
  title: {
    fontSize: 25,
    fontWeight: '700',
    marginBottom: 6,
  },
  subtitle: {
    fontSize: 15,
    lineHeight: 22,
    marginBottom: Spacing.four,
  },
  card: {
    borderWidth: 1,
    borderRadius: Radius.lg,
    padding: Spacing.three,
  },
  errorText: {
    fontSize: 13,
    fontWeight: '500',
    marginBottom: Spacing.two,
  },
  demoBtn: {
    marginTop: 10,
  },
  footerRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    alignItems: 'center',
    gap: 4,
    marginTop: Spacing.four,
  },
  footerText: {
    fontSize: 14,
  },
  footerLink: {
    fontSize: 14,
    fontWeight: '700',
  },
});
