import { Feather } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { Linking, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Glow, Header, IconCircle, Notice, Paragraph, Screen } from '../components/ui';
import { colors, fonts, spacing } from '../constants/theme';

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
    <Screen glows={<Glow color={colors.purpleGlow} size={300} style={{ top: 60, left: -80 }} />}>
      <Header title="Permissões" onBack={() => router.back()} />

      <View style={styles.hero}>
        <IconCircle icon="map-pin" />
        <Text style={styles.title}>Precisamos de uma permissão</Text>
        <Paragraph muted small style={styles.center}>
          Para testar o seu Wi-Fi, o app precisa saber em qual rede você está conectado.
        </Paragraph>
      </View>

      <Card>
        <PermissionItem
          icon="map-pin"
          title="Localização (enquanto usa o app)"
          text="O celular só informa o nome da rede Wi-Fi para apps com essa permissão. Não guardamos nem enviamos a sua localização."
        />
        <View style={styles.divider} />
        <PermissionItem
          icon="wifi"
          title="Rede"
          text="Usada para medir a qualidade da conexão. Já vem liberada no aparelho."
        />
      </Card>

      {wasDenied ? (
        <Notice icon="alert-triangle" color={colors.warn}>
          Sem essa permissão os testes não podem ser feitos. Você pode liberar depois em Ajustes &gt;
          IXC ACS &gt; Localização.
        </Notice>
      ) : null}

      <Button title="Permitir" icon="check" onPress={handleRequest} loading={isRequesting} />
      <Button title="Agora não" variant="outline" onPress={() => router.back()} />
    </Screen>
  );
}

function PermissionItem({ icon, title, text }) {
  return (
    <View style={styles.item}>
      <View style={styles.itemIcon}>
        <Feather name={icon} size={16} color={colors.pink} />
      </View>
      <View style={styles.itemBody}>
        <Text style={styles.itemTitle}>{title}</Text>
        <Paragraph muted small>
          {text}
        </Paragraph>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
  },
  title: {
    color: colors.text,
    fontSize: 20,
    fontFamily: fonts.extrabold,
    textAlign: 'center',
    marginTop: spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
  item: {
    flexDirection: 'row',
    gap: 12,
  },
  itemIcon: {
    width: 32,
    height: 32,
    borderRadius: 10,
    backgroundColor: colors.pinkDim,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: {
    flex: 1,
    gap: 2,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginVertical: spacing.xs,
  },
});
