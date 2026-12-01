import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import {
  Button,
  Header,
  IconCircle,
  MetricTile,
  Notice,
  Paragraph,
  Screen,
  StatusBadge,
} from '../../components/ui';
import { colors, fonts, radius, spacing, statusStyles } from '../../constants/theme';
import { rateMetric } from '../../services/networkTest';
import { getTestById } from '../../services/storage';
import { formatRelativeDateTime, formatValue } from '../../utils/format';

// Mensagem simples (não técnica) para cada resultado
const SUMMARY = {
  SUCESSO: { title: 'Tudo certo!', text: 'Sua internet está funcionando bem. Nenhuma ação é necessária no momento.' },
  ALERTA: { title: 'Atenção', text: 'Sua internet está funcionando, mas com alguma instabilidade.' },
  FALHA: { title: 'Conexão com problemas', text: 'Sua internet está com problemas. O seu provedor já recebeu este resultado.' },
  ERRO: { title: 'Não foi possível medir', text: 'Verifique se a sua internet está funcionando e tente de novo.' },
};

// Legenda e cor de cada métrica conforme a classificação (0 bom, 1 atenção, 2 crítico)
const RATING = [
  { caption: 'Bom', color: colors.ok },
  { caption: 'Atenção', color: colors.warn },
  { caption: 'Crítico', color: colors.err },
];

function metricCaption(metric, value) {
  const rating = rateMetric(metric, value);
  if (rating == null) return { caption: 'Indisponível', color: colors.dim };
  return RATING[rating];
}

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
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color={colors.pink} />
      </View>
    );
  }

  if (test === null) {
    return (
      <Screen>
        <Header title="Resultado" onBack={() => router.back()} />
        <Paragraph muted>Teste não encontrado.</Paragraph>
      </Screen>
    );
  }

  const style = statusStyles[test.status] ?? statusStyles.ERRO;
  const summary = SUMMARY[test.status] ?? SUMMARY.ERRO;

  const metrics = [
    { label: 'Sinal Wi-Fi', value: formatValue(test.signalStrengthDbm, 'dBm'), ...metricCaption('signalStrengthDbm', test.signalStrengthDbm) },
    {
      label: 'Frequência',
      value: formatValue(test.frequencyGhz, 'GHz'),
      caption: test.frequencyGhz == null ? 'Indisponível' : test.frequencyGhz >= 5 ? 'Banda rápida' : 'Banda de alcance',
      color: test.frequencyGhz == null ? colors.dim : colors.muted,
    },
    { label: 'Latência (ping)', value: formatValue(test.pingLatencyMs, 'ms'), ...metricCaption('pingLatencyMs', test.pingLatencyMs) },
    { label: 'Jitter', value: formatValue(test.jitterMs, 'ms'), ...metricCaption('jitterMs', test.jitterMs) },
    { label: 'Perda de pacotes', value: formatValue(test.packetLossPercent, '%'), ...metricCaption('packetLossPercent', test.packetLossPercent) },
    { label: 'Rede (SSID)', value: test.ssid ?? '—', caption: test.ssid ? 'Wi-Fi' : 'Indisponível', color: test.ssid ? colors.muted : colors.dim },
  ];

  return (
    <Screen>
      <Header title="Resultado" onBack={() => router.dismissTo('/')} />

      <View style={styles.hero}>
        <IconCircle icon={style.icon} color={style.color} background={style.dim} size={64} bordered />
        <StatusBadge status={test.status} large />
        <Text style={styles.title}>Resultado do Teste</Text>
        <Paragraph muted small style={styles.center}>
          {formatRelativeDateTime(test.startedAt)}
          {test.deviceModel ? ` · ${test.deviceModel}` : ''}
          {test.origin === 'REMOTO' ? ' · pedido pelo provedor' : ''}
        </Paragraph>
      </View>

      <View style={styles.grid}>
        {metrics.map((metric) => (
          <MetricTile
            key={metric.label}
            label={metric.label}
            value={metric.value}
            caption={metric.caption}
            captionColor={metric.color}
          />
        ))}
      </View>

      <LinearGradient
        colors={[style.dim, 'rgba(0,0,0,0)']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={[styles.summary, { borderColor: style.border }]}
      >
        <Feather name={style.icon} size={20} color={style.color} style={styles.summaryIcon} />
        <View style={styles.flex}>
          <Text style={[styles.summaryTitle, { color: style.color }]}>{summary.title}</Text>
          <Paragraph muted small>
            {summary.text}
          </Paragraph>
        </View>
      </LinearGradient>

      <Notice icon={test.synced ? 'check' : 'upload-cloud'} color={test.synced ? colors.muted : colors.warn}>
        {test.synced
          ? 'Resultado enviado ao seu provedor · Dados imutáveis após o envio'
          : 'Resultado salvo no aparelho, mas ainda não foi enviado ao provedor'}
      </Notice>

      <View style={styles.actions}>
        <Button title="Ver histórico" variant="secondary" onPress={() => router.push('/history')} style={styles.flex} />
        <Button title="Início" onPress={() => router.dismissTo('/')} style={styles.flex} />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  hero: {
    alignItems: 'center',
    gap: 10,
    paddingVertical: spacing.sm,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontFamily: fonts.extrabold,
  },
  center: {
    textAlign: 'center',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  summary: {
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 14,
  },
  summaryIcon: {
    marginTop: 2,
  },
  summaryTitle: {
    fontSize: 13,
    fontFamily: fonts.bold,
    marginBottom: 4,
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
});
