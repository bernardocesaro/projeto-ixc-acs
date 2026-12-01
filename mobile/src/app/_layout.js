import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  Inter_900Black,
  useFonts,
} from '@expo-google-fonts/inter';
import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { Glow, Logo } from '../components/ui';
import { colors } from '../constants/theme';
import { SessionProvider, useSession } from '../contexts/SessionContext';

// Mantém a tela de abertura do sistema até as fontes carregarem
SplashScreen.preventAutoHideAsync();

// Tela de carregamento (equivale à "Splash" do protótipo)
function LoadingScreen() {
  return (
    <View style={styles.loading}>
      <Glow color={colors.purpleGlow} size={320} style={{ top: '10%', left: -60 }} />
      <Glow color={colors.pinkGlow} size={320} style={{ bottom: '10%', right: -60 }} />
      <Logo size="lg" />
      <ActivityIndicator color={colors.pink} style={{ marginTop: 32 }} />
    </View>
  );
}

// Define quais telas podem ser abertas em cada momento:
// 1) sem aceite dos termos  -> só a tela de termos (LGPD)
// 2) sem login              -> só a tela de login
// 3) logado                 -> telas do app
function RootNavigator() {
  const { isLoading, termsAcceptedAt, session } = useSession();

  if (isLoading) return <LoadingScreen />;

  const hasAcceptedTerms = Boolean(termsAcceptedAt);
  const isLoggedIn = Boolean(session);

  return (
    <Stack
      screenOptions={{
        // Os cabeçalhos são desenhados dentro de cada tela, como no protótipo
        headerShown: false,
        contentStyle: { backgroundColor: colors.background },
      }}
    >
      <Stack.Protected guard={!hasAcceptedTerms}>
        <Stack.Screen name="terms" />
      </Stack.Protected>

      <Stack.Protected guard={hasAcceptedTerms && !isLoggedIn}>
        <Stack.Screen name="login" />
      </Stack.Protected>

      <Stack.Protected guard={hasAcceptedTerms && isLoggedIn}>
        <Stack.Screen name="index" />
        <Stack.Screen name="permissions" />
        <Stack.Screen name="test-run" options={{ gestureEnabled: false }} />
        <Stack.Screen name="result/[id]" />
        <Stack.Screen name="history" />
        <Stack.Screen name="remote-request" options={{ presentation: 'modal' }} />
      </Stack.Protected>
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
    Inter_900Black,
  });
  const isReady = fontsLoaded || Boolean(fontError);

  useEffect(() => {
    if (isReady) SplashScreen.hideAsync();
  }, [isReady]);

  // Enquanto a fonte não carrega, a tela de abertura do sistema continua visível
  if (!isReady) return null;

  return (
    <SafeAreaProvider>
      <SessionProvider>
        <StatusBar style="light" />
        <RootNavigator />
      </SessionProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
});
