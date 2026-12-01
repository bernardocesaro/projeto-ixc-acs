import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { colors } from '../constants/theme';
import { SessionProvider, useSession } from '../contexts/SessionContext';

// Define quais telas podem ser abertas em cada momento:
// 1) sem aceite dos termos  -> só a tela de termos (LGPD)
// 2) sem login              -> só a tela de login
// 3) logado                 -> telas do app
function RootNavigator() {
  const { isLoading, termsAcceptedAt, session } = useSession();

  if (isLoading) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  const hasAcceptedTerms = Boolean(termsAcceptedAt);
  const isLoggedIn = Boolean(session);

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.primary,
        headerTitleStyle: { color: colors.text },
        headerBackButtonDisplayMode: 'minimal',
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!hasAcceptedTerms}>
        <Stack.Screen name="terms" options={{ title: 'Termos de uso' }} />
      </Stack.Protected>

      <Stack.Protected guard={hasAcceptedTerms && !isLoggedIn}>
        <Stack.Screen name="login" options={{ headerShown: false }} />
      </Stack.Protected>

      <Stack.Protected guard={hasAcceptedTerms && isLoggedIn}>
        <Stack.Screen name="index" options={{ title: 'IXC ACS' }} />
        <Stack.Screen name="permissions" options={{ title: 'Permissões' }} />
        <Stack.Screen
          name="test-run"
          options={{ title: 'Testando sua conexão', gestureEnabled: false, headerBackVisible: false }}
        />
        <Stack.Screen name="result/[id]" options={{ title: 'Resultado' }} />
        <Stack.Screen name="history" options={{ title: 'Histórico de testes' }} />
        <Stack.Screen
          name="remote-request"
          options={{ title: 'Pedido do provedor', presentation: 'modal' }}
        />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="dark" />
        <RootNavigator />
      </SessionProvider>
    </SafeAreaProvider>
  );
}
