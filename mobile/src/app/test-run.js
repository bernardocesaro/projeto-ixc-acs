import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, AppState, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Paragraph, Screen } from '../components/ui';
import { colors, radius, spacing } from '../constants/theme';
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

// Etapas mostradas ao cliente durante o teste
const STEPS = {
  checking: 'Verificando a conexão…',
  wifi: 'Lendo informações do Wi-Fi…',
  latency: 'Medindo a velocidade de resposta…',
  sending: 'Enviando o resultado ao seu provedor…',
};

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
          shouldAbort: () => wentToBackground.current,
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
        if (error instanceof TestAbortedError) {
          setErrorMessage('O teste foi cancelado porque o app saiu da tela. Mantenha o app aberto até o fim.');
        } else {
          setErrorMessage(error.message || 'Não foi possível concluir o teste.');
        }
      }
    }

    runTest();
  }, [authorizationId, origin, router, session]);

  if (errorMessage) {
    return (
      <Screen>
        <Card>
          <Text style={styles.errorTitle}>Teste não concluído</Text>
          <Paragraph>{errorMessage}</Paragraph>
        </Card>
        <Button title="Voltar ao início" onPress={() => router.dismissTo('/')} />
      </Screen>
    );
  }

  return (
    <Screen scroll={false}>
      <View style={styles.center}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.stepText}>{STEPS[step]}</Text>
        {step === 'latency' ? (
          <View style={styles.progressTrack}>
            <View style={[styles.progressFill, { width: `${Math.round(progress * 100)}%` }]} />
          </View>
        ) : null}
        <Paragraph muted>Mantenha o app aberto até o teste terminar.</Paragraph>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.lg,
  },
  stepText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
    textAlign: 'center',
  },
  progressTrack: {
    width: '100%',
    height: 8,
    borderRadius: radius.sm,
    backgroundColor: colors.border,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.primary,
  },
  errorTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.danger,
  },
});
