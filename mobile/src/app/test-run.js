import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Button, Glow, IconCircle, Paragraph, Screen } from '../components/ui';
import { colors, fonts, radius, spacing } from '../constants/theme';
import { useSession } from '../contexts/SessionContext';
import { sendTestResult } from '../services/api';
import {
  checkWifiConnection,
  classifyResult,
  collectWifiInfo,
  measureLatency,
  TestAbortedError,
} from '../services/networkTest';
import { appendTestToHistory } from '../services/storage';

// Etapas mostradas ao cliente durante o teste, na ordem em que acontecem
const STEPS = [
  { key: 'checking', label: 'Verificando a conexão Wi-Fi' },
  { key: 'wifi', label: 'Analisando o sinal Wi-Fi' },
  { key: 'latency', label: 'Medindo ping, jitter e perda' },
  { key: 'sending', label: 'Enviando o resultado ao provedor' },
];

// Percentual do anel de progresso em cada etapa
function overallProgress(step, latencyProgress) {
  if (step === 'checking') return 5;
  if (step === 'wifi') return 15;
  if (step === 'latency') return 20 + latencyProgress * 70;
  return 95;
}

// Anel de progresso (igual ao do protótipo)
function ProgressRing({ percent }) {
  const size = 128;
  const stroke = 8;
  const r = (size - stroke) / 2 - 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference - (percent / 100) * circumference;

  return (
    <View style={styles.ring}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={colors.s3} strokeWidth={stroke} />
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={colors.pink}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
      </Svg>
      <Text style={styles.ringText}>{Math.round(percent)}%</Text>
    </View>
  );
}

// Executa a bateria de testes. Regras:
// - só roda com o app em primeiro plano (se sair da tela, o teste é cancelado)
// - só roda conectado ao Wi-Fi
// - o resultado é salvo uma única vez e não pode ser editado
export default function TestRunScreen() {
  const router = useRouter();
  const { origin = 'MANUAL', authorizationId } = useLocalSearchParams();
  const { session } = useSession();
  const [step, setStep] = useState('checking');
  const [progress, setProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState('');
  const wentToBackground = useRef(false);
  const wasCancelled = useRef(false);
  const hasStarted = useRef(false);

  // Se o app sair do primeiro plano, marca para interromper o teste
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') wentToBackground.current = true;
    });
    return () => subscription.remove();
  }, []);

  useEffect(() => {
    // Evita rodar duas vezes (o React pode montar a tela de novo em modo de desenvolvimento)
    if (hasStarted.current) return;
    hasStarted.current = true;

    async function runTest() {
      const startedAt = new Date().toISOString();
      try {
        setStep('checking');
        const connection = await checkWifiConnection();
        if (!connection.isWifi) {
          throw new Error('Você não está conectado ao Wi-Fi. Conecte-se e tente novamente.');
        }

        setStep('wifi');
        const wifi = await collectWifiInfo();

        setStep('latency');
        const latency = await measureLatency({
          onProgress: setProgress,
          shouldAbort: () => wentToBackground.current || wasCancelled.current,
        });

        const measurements = { ...wifi, ...latency };
        const test = {
          id: `local-${Date.now()}`,
          deviceInstallId: session?.device?.installId,
          deviceModel: session?.device?.model,
          startedAt,
          finishedAt: new Date().toISOString(),
          status: classifyResult(measurements),
          origin,
          type: 'COMPLETO',
          authorizedByClient: true,
          authorizationId: authorizationId ?? null,
          ssid: measurements.ssid,
          signalStrengthDbm: measurements.signalStrengthDbm,
          frequencyGhz: measurements.frequencyGhz,
          pingLatencyMs: measurements.pingLatencyMs,
          jitterMs: measurements.jitterMs,
          packetLossPercent: measurements.packetLossPercent,
          otherParameters: { networkType: connection.type, ipAddress: measurements.ipAddress },
          synced: false,
        };

        setStep('sending');
        let savedTest = test;
        try {
          savedTest = await sendTestResult(test);
        } catch (error) {
          // Se o envio falhar, o teste fica salvo no aparelho como "não enviado"
          console.warn('Erro ao enviar o teste para a API', error);
        }

        await appendTestToHistory(savedTest);
        router.replace({ pathname: '/result/[id]', params: { id: savedTest.id } });
      } catch (error) {
        // Cancelado pelo próprio cliente: a tela já foi fechada
        if (wasCancelled.current) return;
        if (error instanceof TestAbortedError) {
          setErrorMessage('O teste foi cancelado porque o app saiu da tela. Mantenha o app aberto até o fim.');
        } else {
          setErrorMessage(error.message || 'Não foi possível concluir o teste.');
        }
      }
    }

    runTest();
  }, [authorizationId, origin, router, session]);

  function handleCancel() {
    wasCancelled.current = true;
    router.dismissTo('/');
  }

  if (errorMessage) {
    return (
      <Screen contentStyle={styles.center}>
        <IconCircle icon="x-circle" color={colors.err} background={colors.errDim} size={64} bordered />
        <Text style={styles.title}>Teste não concluído</Text>
        <Paragraph muted style={styles.textCenter}>
          {errorMessage}
        </Paragraph>
        <Button title="Voltar ao início" onPress={() => router.dismissTo('/')} style={styles.fullWidth} />
      </Screen>
    );
  }

  const currentIndex = STEPS.findIndex((item) => item.key === step);

  return (
    <Screen
      scroll={false}
      glows={<Glow color={colors.pinkGlow} size={340} style={{ top: '5%', alignSelf: 'center', opacity: 0.6 }} />}
    >
      <View style={styles.cancelRow}>
        <Pressable onPress={handleCancel} style={styles.cancelButton} accessibilityRole="button">
          <Feather name="x" size={14} color={colors.muted} />
          <Text style={styles.cancelText}>Cancelar</Text>
        </Pressable>
      </View>

      <View style={styles.center}>
        <ProgressRing percent={overallProgress(step, progress)} />
        <Text style={styles.title}>Executando Diagnóstico</Text>
        <Paragraph muted small style={styles.textCenter}>
          Mantenha o app aberto até o teste terminar.
        </Paragraph>
      </View>

      <View style={styles.steps}>
        {STEPS.map((item, index) => {
          const isDone = index < currentIndex;
          const isActive = index === currentIndex;
          return (
            <View
              key={item.key}
              style={[styles.step, isDone && styles.stepDone, isActive && styles.stepActive]}
            >
              <View
                style={[
                  styles.stepIcon,
                  isDone && { backgroundColor: colors.ok },
                  isActive && { backgroundColor: colors.pink },
                ]}
              >
                {isDone ? <Feather name="check" size={14} color="#fff" /> : null}
                {isActive ? <ActivityIndicator size="small" color="#fff" /> : null}
                {!isDone && !isActive ? <Text style={styles.stepNumber}>{index + 1}</Text> : null}
              </View>
              <Text style={[styles.stepLabel, (isDone || isActive) && styles.stepLabelActive]}>
                {item.label}
              </Text>
            </View>
          );
        })}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  textCenter: {
    textAlign: 'center',
  },
  fullWidth: {
    alignSelf: 'stretch',
    marginTop: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 18,
    fontFamily: fonts.extrabold,
    textAlign: 'center',
    marginTop: spacing.md,
  },
  cancelRow: {
    alignItems: 'flex-end',
  },
  cancelButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.sm,
    paddingHorizontal: 14,
    paddingVertical: 6,
  },
  cancelText: {
    color: colors.muted,
    fontSize: 13,
    fontFamily: fonts.medium,
  },
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: spacing.lg,
  },
  ringText: {
    position: 'absolute',
    color: colors.text,
    fontSize: 28,
    fontFamily: fonts.extrabold,
  },
  steps: {
    gap: 10,
    marginTop: spacing.md,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
  },
  stepDone: {
    backgroundColor: colors.okDim,
    borderColor: colors.okBorder,
  },
  stepActive: {
    backgroundColor: colors.pinkDim,
    borderColor: 'rgba(233,30,140,0.25)',
  },
  stepIcon: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: colors.s3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepNumber: {
    color: colors.dim,
    fontSize: 11,
    fontFamily: fonts.semibold,
  },
  stepLabel: {
    flex: 1,
    color: colors.muted,
    fontSize: 13,
    fontFamily: fonts.regular,
  },
  stepLabelActive: {
    color: colors.text,
    fontFamily: fonts.semibold,
  },
});
