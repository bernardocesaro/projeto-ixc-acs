import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text } from 'react-native';

import { Button, Card, MetricRow, Paragraph, Screen, StatusBadge } from '../../components/ui';
import { colors } from '../../constants/theme';
import { getTestById } from '../../services/storage';

// Formata um valor numérico ou mostra "Indisponível" quando o aparelho não informa
function formatValue(value, unit) {
  if (value == null) return 'Indisponível';
  return `${value} ${unit}`;
}

// Mensagem simples (não técnica) para cada resultado
const SUMMARY = {
  SUCESSO: 'Sua internet está funcionando bem.',
  ALERTA: 'Sua internet está funcionando, mas com alguma instabilidade.',
  FALHA: 'Sua internet está com problemas. O seu provedor já recebeu este resultado.',
  ERRO: 'Não conseguimos medir a sua internet. Verifique se ela está funcionando e tente de novo.',
};

// Mostra o resultado de um teste. Somente leitura: o resultado não pode ser alterado.
export default function ResultScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams();
  const [test, setTest] = useState(undefined);

  useEffect(() => {
    async function loadTest() {
      setTest(await getTestById(id));
    }
    loadTest();
  }, [id]);

  if (test === undefined) {
    return <ActivityIndicator style={styles.loading} size="large" color={colors.primary} />;
  }

  if (test === null) {
    return (
      <Screen>
        <Paragraph>Teste não encontrado.</Paragraph>
      </Screen>
    );
  }

  return (
    <Screen>
      <Card>
        <StatusBadge status={test.status} />
        <Text style={styles.summary}>{SUMMARY[test.status]}</Text>
        <Paragraph muted>
          {new Date(test.startedAt).toLocaleString('pt-BR')}
          {test.origin === 'REMOTO' ? ' · pedido pelo provedor' : ''}
        </Paragraph>
      </Card>

      <Card>
        <MetricRow label="Rede Wi-Fi" value={test.ssid ?? 'Indisponível'} />
        <MetricRow label="Força do sinal" hint="quanto mais perto de 0, melhor" value={formatValue(test.signalStrengthDbm, 'dBm')} />
        <MetricRow label="Frequência" value={formatValue(test.frequencyGhz, 'GHz')} />
        <MetricRow label="Tempo de resposta (ping)" hint="quanto menor, melhor" value={formatValue(test.pingLatencyMs, 'ms')} />
        <MetricRow label="Variação (jitter)" hint="quanto menor, melhor" value={formatValue(test.jitterMs, 'ms')} />
        <MetricRow label="Perda de dados" hint="o ideal é 0%" value={formatValue(test.packetLossPercent, '%')} />
      </Card>

      <Paragraph muted>
        {test.synced
          ? 'Resultado enviado ao seu provedor.'
          : 'Resultado salvo no aparelho, mas ainda não foi enviado ao provedor.'}
      </Paragraph>

      <Button title="Voltar ao início" onPress={() => router.dismissTo('/')} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
  },
  summary: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.text,
  },
});
