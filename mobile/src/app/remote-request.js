import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text } from 'react-native';

import { Button, Card, Paragraph, Screen, Title } from '../components/ui';
import { colors } from '../constants/theme';
import { answerRemoteRequest } from '../services/api';

// Pedido de teste remoto feito pelo operador do provedor.
// O teste só acontece se o cliente autorizar, e a mensagem precisa ser simples.
export default function RemoteRequestScreen() {
  const router = useRouter();
  const { requestId, providerName } = useLocalSearchParams();
  const [answering, setAnswering] = useState(null);
  const [errorMessage, setErrorMessage] = useState('');

  const provider = providerName || 'Seu provedor de internet';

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
    <Screen>
      <Title>Podemos testar sua internet?</Title>
      <Card>
        <Paragraph>
          <Text style={styles.bold}>{provider}</Text> quer verificar se a sua internet está
          funcionando bem, para ajudar a resolver algum problema.
        </Paragraph>
        <Paragraph>
          O teste leva menos de 1 minuto. Durante esse tempo, mantenha o app aberto.
        </Paragraph>
        <Paragraph muted>
          O teste só mede a qualidade da conexão. Ele não vê suas mensagens, fotos ou o que você
          faz no celular.
        </Paragraph>
      </Card>

      {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}

      <Button
        title="Autorizar teste"
        onPress={() => handleAnswer('AUTORIZADO')}
        loading={answering === 'AUTORIZADO'}
        disabled={answering !== null}
      />
      <Button
        title="Agora não"
        variant="secondary"
        onPress={() => handleAnswer('RECUSADO')}
        loading={answering === 'RECUSADO'}
        disabled={answering !== null}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  bold: {
    fontWeight: '700',
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
});
