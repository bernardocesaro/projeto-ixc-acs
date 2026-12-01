import { useNetInfo } from '@react-native-community/netinfo';
import * as Location from 'expo-location';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Paragraph, Screen } from '../components/ui';
import { colors, spacing } from '../constants/theme';
import { useSession } from '../contexts/SessionContext';
import { getPendingRemoteRequest, isDemoMode } from '../services/api';

// Tela inicial: situação da conexão, permissões e botão para iniciar o teste
export default function HomeScreen() {
  const router = useRouter();
  const { session, signOut } = useSession();
  const netInfo = useNetInfo();
  const [locationPermission, , refreshLocationPermission] = Location.useForegroundPermissions();
  const [remoteRequest, setRemoteRequest] = useState(null);
  const hasOpenedPermissions = useRef(false);

  const hasPermission = locationPermission?.granted === true;
  const isOnWifi = netInfo.type === 'wifi' && netInfo.isConnected === true;
  const canRunTest = hasPermission && isOnWifi;

  // Na primeira vez, se a permissão ainda não foi pedida, abre a tela de permissões
  useEffect(() => {
    if (locationPermission?.status === 'undetermined' && !hasOpenedPermissions.current) {
      hasOpenedPermissions.current = true;
      router.push('/permissions');
    }
  }, [locationPermission?.status, router]);

  // Sempre que a tela volta a aparecer: atualiza a permissão (pode ter mudado na tela
  // de permissões) e verifica se o provedor pediu um teste remoto
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      refreshLocationPermission();
      async function checkRemoteRequest() {
        try {
          const pending = await getPendingRemoteRequest();
          if (isActive) setRemoteRequest(pending);
        } catch (error) {
          console.warn('Erro ao buscar pedido de teste remoto', error);
        }
      }
      checkRemoteRequest();
      return () => {
        isActive = false;
      };
    }, [refreshLocationPermission]),
  );

  function openRemoteRequest(request) {
    router.push({
      pathname: '/remote-request',
      params: { requestId: String(request.id), providerName: request.providerName ?? '' },
    });
  }

  // Explica em linguagem simples por que o teste não pode ser feito agora
  function getBlockReason() {
    if (!hasPermission) return 'Libere a permissão de localização para fazer o teste.';
    if (!isOnWifi) return 'Conecte-se ao Wi-Fi da sua casa para fazer o teste.';
    return null;
  }

  const blockReason = getBlockReason();
  const firstName = session?.client?.name?.split(' ')[0] ?? '';

  return (
    <Screen>
      <View>
        <Text style={styles.greeting}>Olá{firstName ? `, ${firstName}` : ''}!</Text>
        <Paragraph muted>{session?.client?.providerName}</Paragraph>
      </View>

      {remoteRequest ? (
        <Pressable onPress={() => openRemoteRequest(remoteRequest)}>
          <Card style={styles.requestCard}>
            <Text style={styles.requestTitle}>Seu provedor pediu um teste</Text>
            <Paragraph>Toque aqui para ver e autorizar.</Paragraph>
          </Card>
        </Pressable>
      ) : null}

      <Card>
        <Text style={styles.cardTitle}>Sua conexão agora</Text>
        <StatusLine ok={isOnWifi} text={isOnWifi ? 'Conectado ao Wi-Fi' : 'Não está no Wi-Fi'} />
        <StatusLine
          ok={hasPermission}
          text={hasPermission ? 'Permissão de localização liberada' : 'Permissão de localização pendente'}
          actionLabel={hasPermission ? null : 'Liberar'}
          onAction={() => router.push('/permissions')}
        />
      </Card>

      <Button
        title="Testar minha conexão"
        onPress={() => router.push({ pathname: '/test-run', params: { origin: 'MANUAL' } })}
        disabled={!canRunTest}
      />
      {blockReason ? <Text style={styles.blockReason}>{blockReason}</Text> : null}

      <Button title="Ver histórico de testes" variant="secondary" onPress={() => router.push('/history')} />

      {isDemoMode ? (
        <Button
          title="Simular pedido de teste remoto (demo)"
          variant="secondary"
          onPress={() => openRemoteRequest({ id: 'demo', providerName: session?.client?.providerName })}
        />
      ) : null}

      <View style={styles.footer}>
        <Pressable onPress={signOut} accessibilityRole="button">
          <Text style={styles.signOut}>Sair</Text>
        </Pressable>
      </View>
    </Screen>
  );
}

function StatusLine({ ok, text, actionLabel, onAction }) {
  return (
    <View style={styles.statusLine}>
      <View style={[styles.dot, { backgroundColor: ok ? colors.success : colors.warning }]} />
      <Text style={styles.statusText}>{text}</Text>
      {actionLabel ? (
        <Pressable onPress={onAction} accessibilityRole="button">
          <Text style={styles.statusAction}>{actionLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  greeting: {
    fontSize: 26,
    fontWeight: '700',
    color: colors.text,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
  },
  statusLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.xs,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusText: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
  statusAction: {
    color: colors.primary,
    fontWeight: '600',
  },
  blockReason: {
    textAlign: 'center',
    color: colors.warning,
    fontSize: 14,
  },
  requestCard: {
    borderColor: colors.primary,
    borderWidth: 2,
  },
  requestTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.primary,
  },
  footer: {
    marginTop: 'auto',
    alignItems: 'center',
    paddingVertical: spacing.md,
  },
  signOut: {
    color: colors.danger,
    fontWeight: '600',
    fontSize: 15,
  },
});
