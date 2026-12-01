import { Feather } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Glow, IconCircle, Notice, Paragraph, Screen } from '../components/ui';
import { colors, fonts, gradients, radius, spacing } from '../constants/theme';
import { answerRemoteRequest } from '../services/api';

// Pedido de teste remoto feito pelo operador do provedor.
// O teste só acontece se o cliente autorizar, e a mensagem precisa ser simples.
export default function RemoteRequestScreen() {
  const router = useRouter();
  const { requestId, providerName } = useLocalSearchParams();
  const [answering, setAnswering] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const provider = providerName || 'seu provedor de internet';

  async function handleAnswer(status) {
    setErrorMessage('');
    setAnswering(status);
    try {
      await answerRemoteRequest(requestId, status);
      if (status === 'AUTORIZADO') {
        router.replace({
          pathname: '/test-run',
          params: { origin: 'REMOTO', authorizationId: String(requestId) },
        });
      } else {
        router.back();
      }
    } catch {
      setErrorMessage('Não foi possível enviar a sua resposta. Tente novamente.');
    } finally {
      setAnswering(null);
    }
  }

  return (
    <Screen
      contentStyle={styles.content}
      glows={<Glow color={colors.purpleGlow} size={340} style={{ top: '12%', alignSelf: 'center' }} />}
    >
      {/* Ícone com anéis, como no protótipo */}
      <View style={styles.rings}>
        <View style={[styles.ring, styles.ringOuter]} />
        <View style={[styles.ring, styles.ringMiddle]} />
        <IconCircle icon="radio" color={colors.purple} background={colors.purpleDim} size={90} bordered />
      </View>

      <View style={styles.pill}>
        <Feather name="zap" size={12} color={colors.purple} />
        <Text style={styles.pillText}>Solicitação de Teste Remoto</Text>
      </View>

      <Text style={styles.title}>Podemos testar sua internet?</Text>
      <Paragraph muted style={styles.center}>
        A equipe técnica de <Text style={styles.bold}>{provider}</Text> quer verificar se a sua
        internet está funcionando bem, para ajudar a resolver algum problema. O teste leva menos de
        1 minuto.
      </Paragraph>

      <Notice icon="shield" style={styles.fullWidth}>
        O teste só mede a qualidade da conexão. Ele não vê suas mensagens, fotos ou o que você faz no
        celular, e você pode recusar.
      </Notice>

      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <View style={styles.actions}>
        <Button
          title="Autorizar e iniciar teste"
          icon="check"
          colorsOverride={gradients.remote}
          onPress={() => handleAnswer('AUTORIZADO')}
          loading={answering === 'AUTORIZADO'}
          disabled={answering !== null && answering !== 'AUTORIZADO'}
        />
        <Button
          title="Agora não"
          icon="x"
          variant="outline"
          onPress={() => handleAnswer('RECUSADO')}
          loading={answering === 'RECUSADO'}
          disabled={answering !== null && answering !== 'RECUSADO'}
        />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  rings: {
    width: 134,
    height: 134,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  ring: {
    position: 'absolute',
    borderWidth: 2,
    borderRadius: 999,
  },
  ringOuter: {
    width: 134,
    height: 134,
    borderColor: 'rgba(123,63,206,0.15)',
  },
  ringMiddle: {
    width: 110,
    height: 110,
    borderColor: 'rgba(123,63,206,0.3)',
  },
  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.purpleDim,
    borderWidth: 1,
    borderColor: 'rgba(123,63,206,0.3)',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  pillText: {
    color: colors.purple,
    fontSize: 12,
    fontFamily: fonts.bold,
  },
  title: {
    color: colors.text,
    fontSize: 22,
    lineHeight: 28,
    fontFamily: fonts.extrabold,
    textAlign: 'center',
  },
  center: {
    textAlign: 'center',
  },
  bold: {
    color: colors.text,
    fontFamily: fonts.bold,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
  error: {
    color: colors.err,
    fontSize: 13,
    fontFamily: fonts.medium,
  },
  actions: {
    alignSelf: 'stretch',
    gap: 12,
  },
});
