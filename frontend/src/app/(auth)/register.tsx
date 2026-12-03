import { Link, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormInput } from '@/components/ui/FormInput';
import { KeyboardShiftScrollView } from '@/components/ui/KeyboardShiftScrollView';
import { PrimaryButton } from '@/components/ui/PrimaryButton';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';

export default function RegisterScreen() {
  const theme = useTheme();
  const router = useRouter();
  const { register } = useAuth();

  const [name, setName] = useState('');
  const [businessName, setBusinessName] = useState('');
  const [number, setNumber] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleRegister = async () => {
    if (!name.trim()) {
      setError('Owner name is required.');
      return;
    }
    if (!businessName.trim()) {
      setError('Business name is required.');
      return;
    }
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
      await register({
        name: name.trim(),
        businessName: businessName.trim(),
        number: cleanedNumber,
        password,
      });
      router.replace('/(tabs)/parties');
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to create account.'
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
            <Text style={[styles.title, { color: theme.text }]}>Create Business Khata</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              Set up your offline shop profile to start tracking customer & supplier balances.
            </Text>

            <View
              style={[
                styles.card,
                { backgroundColor: theme.surface, borderColor: theme.border },
              ]}>
              <FormInput
                label="Your Name"
                placeholder="e.g. Amit Sharma"
                value={name}
                onChangeText={setName}
              />

              <FormInput
                label="Business / Shop Name"
                placeholder="e.g. Sharma General Store"
                value={businessName}
                onChangeText={setBusinessName}
              />

              <FormInput
                label="Mobile Number"
                prefix="+91"
                placeholder="10-digit mobile number"
                value={number}
                onChangeText={setNumber}
                keyboardType="phone-pad"
                maxLength={10}
              />

              <FormInput
                label="Password"
                placeholder="Create password (min 4 chars)"
                value={password}
                onChangeText={setPassword}
                secureTextEntry
              />

              {error ? <Text style={[styles.errorText, { color: theme.give }]}>{error}</Text> : null}

              <PrimaryButton
                title={isSubmitting ? 'Creating Account...' : 'Create Account'}
                onPress={handleRegister}
                disabled={isSubmitting}
              />
            </View>

            <View style={styles.footerRow}>
              <Text style={[styles.footerText, { color: theme.textSecondary }]}>
                Already have a khata?{' '}
              </Text>
              <Link href="/(auth)/login" asChild>
                <Pressable>
                  <Text style={[styles.footerLink, { color: theme.primary }]}>Login</Text>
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
  title: {
    fontSize: 26,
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
