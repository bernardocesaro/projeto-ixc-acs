import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text } from 'react-native';

import { Button, Card, Paragraph, Screen, Title } from '../components/ui';
import { colors, spacing } from '../constants/theme';

// Explica e solicita as permissões necessárias para os testes.
// Sem a permissão de localização, os testes não são executados
// (o sistema exige essa permissão para informar o nome da rede Wi-Fi).
export default function PermissionsScreen() {
  const router = useRouter();
  const [isRequesting, setIsRequesting] = useState(false);
  const [wasDenied, setWasDenied] = useState(false);

  async function handleRequest() {
    setIsRequesting(true);
    try {
      const { status, canAskAgain } = await Location.requestForegroundPermissionsAsync();
      if (status === 'granted') {
        router.back();
        return;
      }
      setWasDenied(true);
      // Se o usuário negou de vez, só é possível liberar pelos Ajustes do aparelho
      if (!canAskAgain) {
        await Linking.openSettings();
      }
    } finally {
      setIsRequesting(false);
    }
  }

  return (
    <Screen>
      <Title>Precisamos de uma permissão</Title>
      <Paragraph muted>
        Para testar o seu Wi-Fi, o app precisa saber em qual rede você está conectado.
      </Paragraph>

      <Card>
        <Text style={styles.itemTitle}>📍 Localização (enquanto usa o app)</Text>
        <Paragraph>
          O celular só informa o nome da rede Wi-Fi para apps com essa permissão. Não guardamos
          nem enviamos a sua localização.
        </Paragraph>

        <Text style={styles.itemTitle}>📶 Rede</Text>
        <Paragraph>
          Usada para medir a qualidade da conexão. Já vem liberada no aparelho.
        </Paragraph>
      </Card>

      {wasDenied ? (
        <Text style={styles.warning}>
          Sem essa permissão os testes não podem ser feitos. Você pode liberar depois em Ajustes
          &gt; IXC ACS &gt; Localização.
        </Text>
      ) : null}

      <Button title="Permitir" onPress={handleRequest} loading={isRequesting} />
      <Button title="Agora não" variant="secondary" onPress={() => router.back()} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  itemTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.xs,
  },
  warning: {
    color: colors.warning,
    fontSize: 14,
    lineHeight: 20,
  },
});
