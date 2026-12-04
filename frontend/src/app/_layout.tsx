import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, useColorScheme, View } from 'react-native';

import { AuthProvider, useAuth } from '@/context/AuthContext';
import { LanguageProvider } from '@/context/LanguageContext';
import { LedgerProvider } from '@/context/LedgerContext';
import { useTheme } from '@/hooks/use-theme';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { isHydrating } = useAuth();
  const theme = useTheme();

  if (isHydrating) {
    return (
      <View
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: theme.background,
        }}>
        <ActivityIndicator size="large" color={theme.primary} />
      </View>
    );
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="(auth)" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="party/[id]" />
      <Stack.Screen name="party/add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="site/[id]" />
      <Stack.Screen name="site/add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="transaction/add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="products/index" />
      <Stack.Screen name="reports/date-summary" />
      <Stack.Screen name="reports/pending-collections" />
      <Stack.Screen name="reports/pending-payments" />
      <Stack.Screen name="reports/site-bills" />
      <Stack.Screen name="reports/recent-entries" />
      <Stack.Screen name="data-management/export" />
      <Stack.Screen name="data-management/import" />
      <Stack.Screen name="data-management/backup" />
    </Stack>
  );
}

export default function RootLayout() {
  const colorScheme = useColorScheme();

  useEffect(() => {
    SplashScreen.hideAsync().catch(() => {});
  }, []);

  return (
    <ThemeProvider value={colorScheme === 'dark' ? DarkTheme : DefaultTheme}>
      <LanguageProvider>
        <AuthProvider>
          <LedgerProvider>
            <StatusBar style={colorScheme === 'dark' ? 'light' : 'dark'} />
            <RootNavigator />
          </LedgerProvider>
        </AuthProvider>
      </LanguageProvider>
    </ThemeProvider>
  );
}
