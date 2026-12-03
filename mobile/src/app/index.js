import { Feather } from '@expo/vector-icons';
import { useNetInfo } from '@react-native-community/netinfo';
import * as Location from 'expo-location';
import { LinearGradient } from 'expo-linear-gradient';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Glow, IconButton, Notice, Screen, SectionTitle } from '../components/ui';
import { colors, fonts, gradients, radius, spacing, statusStyles } from '../constants/theme';
import { useSession } from '../contexts/SessionContext';
import { getPendingRemoteRequest, isDemoMode } from '../services/api';
import { getTestHistory } from '../services/storage';
import { formatRelativeDateTime, formatTime } from '../utils/format';

// Intervalo para verificar se o provedor pediu um teste remoto (10 segundos)
const REMOTE_REQUEST_CHECK_MS = 10000;

// Mensagem do cartão de status, conforme o resultado do último teste
const LAST_TEST_MESSAGE = {
  SUCESSO: 'Tudo normal',
  ALERTA: 'Alguma instabilidade',
  FALHA: 'Seu provedor já recebeu o resultado',
  ERRO: 'O último teste não foi concluído',
};

// Converte a força do sinal (0 a 100%, só no Android) em 0 a 4 barrinhas
function signalBars(strength) {
  if (strength == null) return null;
  return Math.max(1, Math.min(4, Math.ceil(strength / 25)));
}

// Tela inicial: situação da conexão, permissões e botão para iniciar o teste
export default function HomeScreen() {
  const router = useRouter();
  const { session, signOut } = useSession();
  const netInfo = useNetInfo();
  const [locationPermission, , refreshLocationPermission] = Location.useForegroundPermissions();
  const [remoteRequest, setRemoteRequest] = useState(null);
  const [recentTests, setRecentTests] = useState([]);
  const hasOpenedPermissions = useRef(false);

  const hasPermission = locationPermission?.granted === true;
  const isOnWifi = netInfo.type === 'wifi' && netInfo.isConnected === true;
  const canRunTest = hasPermission && isOnWifi;
  const wifiDetails = isOnWifi ? netInfo.details ?? {} : {};
  const bars = signalBars(wifiDetails.strength);
  const lastTest = recentTests[0];

  // Na primeira vez, se a permissão ainda não foi pedida, abre a tela de permissões
  useEffect(() => {
    if (locationPermission?.status === 'undetermined' && !hasOpenedPermissions.current) {
      hasOpenedPermissions.current = true;
      router.push('/permissions');
    }
  }, [locationPermission?.status, router]);

  // Sempre que a tela volta a aparecer: atualiza a permissão (pode ter mudado na tela
  // de permissões), o histórico e verifica se o provedor pediu um teste remoto.
  // Enquanto a tela estiver aberta, verifica de novo a cada 10 segundos, para o
  // pedido feito no dashboard web aparecer no celular sem precisar sair e voltar.
  useFocusEffect(
    useCallback(() => {
      let isActive = true;
      refreshLocationPermission();

      async function checkRemoteRequest() {
        // Com o app em segundo plano não faz a consulta (economiza bateria e dados)
        if (AppState.currentState !== 'active') return;
        try {
          const pending = await getPendingRemoteRequest();
          if (isActive) setRemoteRequest(pending || null);
        } catch (error) {
          console.warn('Erro ao buscar pedido de teste remoto', error);
        }
      }

      async function loadData() {
        const history = await getTestHistory();
        if (isActive) setRecentTests(history.slice(0, 3));
        await checkRemoteRequest();
      }

      loadData();
      const intervalId = setInterval(checkRemoteRequest, REMOTE_REQUEST_CHECK_MS);

      return () => {
        isActive = false;
        clearInterval(intervalId);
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
  const clientName = session?.client?.name ?? '';
  const lastStatus = lastTest ? statusStyles[lastTest.status] ?? statusStyles.ERRO : null;

  return (
    <Screen glows={<Glow color={colors.purpleGlow} size={300} style={{ top: -60, right: -120 }} />}>
      {/* Cabeçalho */}
      <View style={styles.header}>
        <View style={styles.flex}>
          <Text style={styles.hello}>Olá, bem-vindo 👋</Text>
          <Text style={styles.name} numberOfLines={1}>
            {clientName}
          </Text>
        </View>
        <IconButton
          icon="bell"
          label="Pedidos do provedor"
          showDot={Boolean(remoteRequest)}
          onPress={() => remoteRequest && openRemoteRequest(remoteRequest)}
        />
      </View>

      {/* Pedido de teste remoto pendente */}
      {remoteRequest ? (
        <Pressable onPress={() => openRemoteRequest(remoteRequest)} style={styles.requestCard}>
          <Feather name="radio" size={20} color={colors.purple} />
          <View style={styles.flex}>
            <Text style={styles.requestTitle}>Seu provedor pediu um teste</Text>
            <Text style={styles.requestText}>Toque aqui para ver e autorizar.</Text>
          </View>
          <Feather name="chevron-right" size={18} color={colors.muted} />
        </Pressable>
      ) : null}

      {/* Cartão da conexão */}
      <LinearGradient
        colors={gradients.card}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.connectionCard}
      >
        <Glow color={colors.purpleGlow} size={140} style={{ top: -50, right: -50 }} />
        <View style={styles.connectionTop}>
          <View style={styles.flex}>
            <View style={styles.connectionStatus}>
              <View style={[styles.dot, { backgroundColor: isOnWifi ? colors.ok : colors.warn }]} />
              <Text style={[styles.connectionStatusText, { color: isOnWifi ? colors.ok : colors.warn }]}>
                {isOnWifi ? 'Conectado' : 'Sem Wi-Fi'}
              </Text>
            </View>
            <Text style={styles.ssid} numberOfLines={1}>
              {wifiDetails.ssid ?? (isOnWifi ? 'Rede Wi-Fi' : 'Não conectado')}
            </Text>
            <Text style={styles.connectionHint}>
              {session?.client?.providerName ?? 'Seu provedor'}
            </Text>
          </View>
          {bars ? (
            <View style={styles.bars}>
              {[1, 2, 3, 4].map((level) => (
                <View
                  key={level}
                  style={[
                    styles.bar,
                    { height: 6 + level * 5, backgroundColor: level <= bars ? colors.pink : colors.dim },
                  ]}
                />
              ))}
            </View>
          ) : (
            <Feather name="wifi" size={26} color={isOnWifi ? colors.pink : colors.dim} />
          )}
        </View>

        <View style={styles.miniRow}>
          <MiniTile
            label="Frequência"
            value={wifiDetails.frequency ? (wifiDetails.frequency < 3000 ? '2.4 GHz' : '5 GHz') : '—'}
          />
          <MiniTile label="Dispositivo" value={session?.device?.model ?? '—'} />
          <MiniTile label="Último teste" value={lastTest ? formatTime(lastTest.startedAt) : '—'} />
        </View>
      </LinearGradient>

      {/* Status do último teste */}
      {lastStatus ? (
        <View style={[styles.statusCard, { backgroundColor: lastStatus.dim, borderColor: lastStatus.border }]}>
          <Feather name={lastStatus.icon} size={22} color={lastStatus.color} />
          <View style={styles.flex}>
            <Text style={[styles.statusTitle, { color: lastStatus.color }]}>Conexão {lastStatus.label}</Text>
            <Text style={styles.statusText}>
              Último teste: {formatRelativeDateTime(lastTest.startedAt)} · {LAST_TEST_MESSAGE[lastTest.status]}
            </Text>
          </View>
        </View>
      ) : null}

      {/* Permissão pendente */}
      {!hasPermission ? (
        <Pressable onPress={() => router.push('/permissions')}>
          <Notice icon="map-pin" color={colors.warn}>
            Permissão de localização pendente. Toque para liberar.
          </Notice>
        </Pressable>
      ) : null}

      {/* Botão principal */}
      <Pressable
        disabled={!canRunTest}
        onPress={() => router.push({ pathname: '/test-run', params: { origin: 'MANUAL' } })}
        style={({ pressed }) => [pressed && styles.pressed]}
        accessibilityRole="button"
        accessibilityState={{ disabled: !canRunTest }}
      >
        <LinearGradient
          colors={canRunTest ? gradients.primary : [colors.s3, colors.s3]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.startButton}
        >
          <View style={[styles.playCircle, !canRunTest && styles.playCircleDisabled]}>
            <Feather name="play" size={20} color={canRunTest ? '#fff' : colors.dim} />
          </View>
          <View>
            <Text style={[styles.startTitle, !canRunTest && styles.disabledText]}>Iniciar Teste</Text>
            <Text style={[styles.startSubtitle, !canRunTest && styles.disabledText]}>
              Bateria completa de diagnóstico
            </Text>
          </View>
        </LinearGradient>
      </Pressable>
      {blockReason ? <Text style={styles.blockReason}>{blockReason}</Text> : null}

      {/* Testes recentes */}
      <SectionTitle action="Ver todos" onAction={() => router.push('/history')}>
        Testes Recentes
      </SectionTitle>
      {recentTests.length === 0 ? (
        <Notice icon="clock">Nenhum teste feito neste aparelho ainda.</Notice>
      ) : (
        recentTests.map((test) => {
          const style = statusStyles[test.status] ?? statusStyles.ERRO;
          return (
            <Pressable
              key={test.id}
              onPress={() => router.push({ pathname: '/result/[id]', params: { id: test.id } })}
              style={({ pressed }) => [styles.recentItem, pressed && styles.pressed]}
            >
              <View>
                <Text style={styles.recentDate}>{formatRelativeDateTime(test.startedAt)}</Text>
                <Text style={styles.recentStatus}>{style.label}</Text>
              </View>
              <View style={styles.recentRight}>
                <Text style={[styles.recentPing, { color: style.color }]}>
                  {test.pingLatencyMs != null ? `${test.pingLatencyMs}ms` : '—'}
                </Text>
                <View style={[styles.dot, { backgroundColor: style.color }]} />
              </View>
            </Pressable>
          );
        })
      )}

      {isDemoMode ? (
        <Button
          title="Simular pedido de teste remoto (demo)"
          icon="radio"
          variant="outline"
          onPress={() => openRemoteRequest({ id: 'demo', providerName: session?.client?.providerName })}
        />
      ) : null}

      <Pressable onPress={signOut} accessibilityRole="button" style={styles.signOut}>
        <Feather name="log-out" size={14} color={colors.muted} />
        <Text style={styles.signOutText}>Sair</Text>
      </Pressable>
    </Screen>
  );
}

function MiniTile({ label, value }) {
  return (
    <View style={styles.miniTile}>
      <Text style={styles.miniLabel}>{label}</Text>
      <Text style={styles.miniValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  pressed: {
    opacity: 0.85,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  hello: {
    color: colors.muted,
    fontSize: 12,
    fontFamily: fonts.regular,
  },
  name: {
    color: colors.text,
    fontSize: 20,
    fontFamily: fonts.extrabold,
  },
  requestCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.purpleDim,
    borderWidth: 1,
    borderColor: 'rgba(123,63,206,0.35)',
    borderRadius: radius.md,
    padding: 14,
  },
  requestTitle: {
    color: colors.text,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  requestText: {
    color: colors.muted,
    fontSize: 11,
    fontFamily: fonts.regular,
  },
  connectionCard: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: 18,
    gap: 14,
    overflow: 'hidden',
  },
  connectionTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  connectionStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginBottom: 6,
  },
  connectionStatusText: {
    fontSize: 12,
    fontFamily: fonts.semibold,
  },
  ssid: {
    color: colors.text,
    fontSize: 16,
    fontFamily: fonts.bold,
  },
  connectionHint: {
    color: colors.muted,
    fontSize: 11,
    fontFamily: fonts.regular,
    marginTop: 4,
  },
  bars: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 3,
  },
  bar: {
    width: 6,
    borderRadius: 3,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  miniRow: {
    flexDirection: 'row',
    gap: 10,
  },
  miniTile: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderRadius: radius.sm,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  miniLabel: {
    color: colors.muted,
    fontSize: 10,
    fontFamily: fonts.regular,
    marginBottom: 2,
  },
  miniValue: {
    color: colors.text,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  statusCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  statusTitle: {
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  statusText: {
    color: colors.muted,
    fontSize: 11,
    fontFamily: fonts.regular,
    marginTop: 2,
  },
  startButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
    borderRadius: radius.lg,
    padding: 20,
  },
  playCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  playCircleDisabled: {
    backgroundColor: colors.s2,
  },
  startTitle: {
    color: '#fff',
    fontSize: 16,
    fontFamily: fonts.extrabold,
  },
  startSubtitle: {
    color: 'rgba(255,255,255,0.7)',
    fontSize: 12,
    fontFamily: fonts.regular,
  },
  disabledText: {
    color: colors.dim,
  },
  blockReason: {
    color: colors.warn,
    fontSize: 12,
    fontFamily: fonts.medium,
    textAlign: 'center',
    marginTop: -spacing.sm,
  },
  recentItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    marginTop: -spacing.sm,
  },
  recentDate: {
    color: colors.muted,
    fontSize: 11,
    fontFamily: fonts.regular,
    marginBottom: 2,
  },
  recentStatus: {
    color: colors.text,
    fontSize: 13,
    fontFamily: fonts.semibold,
  },
  recentRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  recentPing: {
    fontSize: 12,
    fontFamily: fonts.semibold,
  },
  signOut: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: spacing.md,
    marginTop: 'auto',
  },
  signOutText: {
    color: colors.muted,
    fontSize: 13,
    fontFamily: fonts.semibold,
  },
});
