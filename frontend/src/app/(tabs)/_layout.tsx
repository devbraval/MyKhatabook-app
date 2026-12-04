import { Redirect } from 'expo-router';
import { Tabs } from 'expo-router/js-tabs';
import React from 'react';
import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/ui/AppIcon';
import { Radius } from '@/constants/theme';
import { useAuth } from '@/context/AuthContext';
import { useLanguage } from '@/context/LanguageContext';
import { useTheme } from '@/hooks/use-theme';

export default function TabsLayout() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { isAuthenticated } = useAuth();
  const { t } = useLanguage();

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: theme.primary,
        tabBarInactiveTintColor: theme.textSecondary,
        tabBarStyle: {
          backgroundColor: theme.surface,
          borderTopColor: theme.border,
          height: 60 + insets.bottom,
          paddingBottom: Math.max(insets.bottom, 6),
          paddingTop: 4,
        },
        tabBarItemStyle: {
          paddingHorizontal: 2,
        },
        tabBarLabelStyle: {
          fontSize: 10.5,
          fontWeight: '600',
        },
      }}>
      <Tabs.Screen
        name="parties"
        options={{
          title: t('tabParties'),
          tabBarIcon: ({ color }) => (
            <AppIcon name="parties" size={20} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="sites"
        options={{
          title: t('tabSites'),
          tabBarIcon: ({ color }) => (
            <AppIcon name="site" size={20} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="quick-add"
        options={{
          title: '',
          tabBarAccessibilityLabel: t('tabQuickAdd'),
          tabBarIcon: ({ focused }) => (
            <View
              style={[
                styles.plusFab,
                {
                  backgroundColor: theme.primary,
                  borderColor: focused ? theme.primaryLight : theme.surface,
                },
              ]}>
              <AppIcon name="add" size={24} color={theme.primaryText} />
            </View>
          ),
        }}
      />
      <Tabs.Screen
        name="reports"
        options={{
          title: t('tabReports'),
          tabBarIcon: ({ color }) => (
            <AppIcon name="reports" size={20} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: t('tabProfile'),
          tabBarIcon: ({ color }) => (
            <AppIcon name="profile" size={20} color={color} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  plusFab: {
    width: 44,
    height: 44,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    marginTop: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.2,
    shadowRadius: 5,
    elevation: 5,
  },
});
