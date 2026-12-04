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
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';

export default function RegisterScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { register } = useAuth();
  const { t } = useLanguage();

  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [number, setNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async () => {
    if (!name.trim()) {
      setError(t('errOwnerNameRequired'));
      return;
    }
    if (!businessName.trim()) {
      setError(t('errBusinessNameRequired'));
      return;
    }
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
      await register({
        name: name.trim(),
        businessName: businessName.trim(),
        number: cleanedNumber,
        password,
      });
      router.replace('/(tabs)/parties');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : t('errUnableCreateAccount')
      );
    } finally {
      setIsSubmitting(false);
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

            <Text style={[styles.title, { color: theme.text }]}>
              {t('createBusinessKhata')}
            </Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {t('createKhataSubtitle')}
            </Text>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <FormInput
                label={t('yourName')}
                placeholder={t('yourNamePlaceholder')}
                value={name}
                onChangeText={setName}
              />

              <FormInput
                label={t('businessShopName')}
                placeholder={t('businessShopPlaceholder')}
                value={businessName}
                onChangeText={setBusinessName}
              />

              <FormInput
                label={t('mobileNumber')}
                prefix="+91"
                placeholder={t('tenDigitPlaceholder')}
                value={number}
                onChangeText={setNumber}
                keyboardType="phone-pad"
                maxLength={10}
              />

              <FormInput
                label={t('password')}
                placeholder={t('createPasswordPlaceholder')}
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              {error ? <Text style={[styles.errorText, { color: theme.give }]}>{error}</Text> : null}

              <PrimaryButton
                title={isSubmitting ? t('creatingAccount') : t('createAccount')}
                onPress={handleRegister}
                disabled={isSubmitting}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: theme.textSecondary }]}>
                {t('alreadyHaveKhata')}
              </Text>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text style={[styles.footerLink, { color: theme.primary }]}>
                    {t('login')}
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
  title: {
    fontSize: 24,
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
