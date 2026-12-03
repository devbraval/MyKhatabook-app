import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/ui/AppIcon';
import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';

export default function LoginScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { login } = useAuth();

  const [number, setNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleLogin = async () => {
    const cleanedNumber = number.replace(/\D/g, '');
    if (cleanedNumber.length < 10) {
      setError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (password.trim().length < 4) {
      setError('Password must be at least 4 characters.');
      return;
    }

    setIsSubmitting(true);
    setError('');
    try {
      await login({ number: cleanedNumber, password });
      router.replace('/(tabs)/parties');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: theme.background }]}>
      <KeyboardShiftScrollView
        contentContainerStyle={styles.scrollContent}>
          <View style={styles.container}>
            <View style={styles.brandHeader}>
              <View style={[styles.logoBox, { backgroundColor: theme.primaryLight }]}>
                <AppIcon name="cashbook" size={28} color={theme.primary} />
              </View>
              <Text style={[styles.brandName, { color: theme.primary }]}>MyKhata</Text>
            </View>

            <Text style={[styles.title, { color: theme.text }]}>Welcome back</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Sign in with your mobile number to manage your offline business khata.
            </Text>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <FormInput
                label="Mobile Number"
                prefix="+91"
                placeholder="Enter 10-digit number"
                value={number}
                onChangeText={setNumber}
                keyboardType="phone-pad"
                maxLength={10}
              />

              <FormInput
                label="Password"
                placeholder="Enter your password"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              {error ? <Text style={[styles.errorText, { color: theme.give }]}>{error}</Text> : null}

              <PrimaryButton
                title={isSubmitting ? 'Signing in...' : 'Login to Khata'}
                onPress={handleLogin}
                disabled={isSubmitting}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: theme.textSecondary }]}>
                New to MyKhata?{' '}
              </Text>
              <Link href="/(auth)/register" asChild>
                <Pressable>
                  <Text style={[styles.footerLink, { color: theme.primary }]}>
                    Create Business Account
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
    padding: Spacing.four,
    paddingBottom: Spacing.five,
  },
  container: {
    width: '100%',
    maxWidth: MaxContentWidth / 1.5,
    alignSelf: 'center',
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
    fontSize: 28,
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
    justifyContent: 'center',
    alignItems: 'center',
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
