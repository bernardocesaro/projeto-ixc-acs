import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, Paragraph, Screen, Title } from '../components/ui';
import { colors, radius, spacing } from '../constants/theme';
import { useSession } from '../contexts/SessionContext';
import { isDemoMode, loginClient } from '../services/api';
import { getDeviceInfo } from '../services/device';

// Login do cliente com o usuário e a senha do Wi-Fi do roteador (não é o PPPoE)
export default function LoginScreen() {
  const { signIn } = useSession();
  const [wifiUsername, setWifiUsername] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const canSubmit = wifiUsername.trim().length > 0 && wifiPassword.length > 0;

  async function handleLogin() {
    setErrorMessage('');
    setIsSubmitting(true);
    try {
      const device = await getDeviceInfo();
      const { token, client } = await loginClient({
        wifiUsername: wifiUsername.trim(),
        wifiPassword,
        device,
      });
      // A senha não é guardada no aparelho, só o token retornado pela API
      await signIn({ token, client, device });
    } catch (error) {
      setErrorMessage(error.message || 'Não foi possível entrar. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <Screen edges={['top', 'bottom']}>
        <View style={styles.header}>
          <Text style={styles.logo}>IXC ACS</Text>
          <Title>Entrar</Title>
          <Paragraph muted>
            Use o mesmo usuário e senha do Wi-Fi do seu roteador. Eles costumam estar na etiqueta
            do aparelho ou no contrato com o provedor.
          </Paragraph>
        </View>

        <Card>
          <Text style={styles.label}>Usuário do Wi-Fi</Text>
          <TextInput
            style={styles.input}
            value={wifiUsername}
            onChangeText={setWifiUsername}
            placeholder="Ex.: joao.silva"
            autoCapitalize="none"
            autoCorrect={false}
            textContentType="username"
            returnKeyType="next"
          />

          <Text style={styles.label}>Senha do Wi-Fi</Text>
          <TextInput
            style={styles.input}
            value={wifiPassword}
            onChangeText={setWifiPassword}
            placeholder="Digite a senha"
            secureTextEntry
            autoCapitalize="none"
            textContentType="password"
            returnKeyType="done"
            onSubmitEditing={canSubmit ? handleLogin : undefined}
          />

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        </Card>

        <Button
          title="Entrar"
          onPress={handleLogin}
          disabled={!canSubmit}
          loading={isSubmitting}
        />

        {isDemoMode ? (
          <Paragraph muted>
            Modo demonstração: sem servidor configurado. Qualquer usuário com senha de 4 ou mais
            caracteres entra.
          </Paragraph>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  header: {
    gap: spacing.sm,
    marginTop: spacing.xl,
  },
  logo: {
    fontSize: 14,
    fontWeight: '800',
    letterSpacing: 2,
    color: colors.primary,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.text,
  },
  input: {
    minHeight: 48,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    fontSize: 16,
    color: colors.text,
    backgroundColor: colors.background,
    marginBottom: spacing.sm,
  },
  error: {
    color: colors.danger,
    fontSize: 14,
  },
});
