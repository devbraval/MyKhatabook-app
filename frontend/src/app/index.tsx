import { Redirect } from 'expo-router';
import { ActivityIndicator, View } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/hooks/use-theme';

export default function IndexRedirect() {
  const { isAuthenticated, isHydrating } = useAuth();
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

  if (isAuthenticated) {
    return <Redirect href="/(tabs)/parties" />;
  }

  return <Redirect href="/(auth)/login" />;
}
