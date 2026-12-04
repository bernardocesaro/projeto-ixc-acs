import { useState } from 'react';
import { KeyboardAvoidingView, Platform, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Glow, Logo, Notice, Paragraph, Screen, Title } from '../components/ui';
import { colors, fonts, spacing } from '../constants/theme';
import { useSession } from '../contexts/SessionContext';
import { isDemoMode, loginClient } from '../services/api';
import { getDeviceInfo } from '../services/device';

// Login do cliente com o usuário e a senha do Wi-Fi do roteador (não é o PPPoE)
export default function LoginScreen() {
  const { signIn, sessionExpired } = useSession();
  const [wifiUsername, setWifiUsername] = useState('');
  const [wifiPassword, setWifiPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [focusedField, setFocusedField] = useState(null);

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
    <KeyboardAvoidingView style={styles.flex} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen
        contentStyle={styles.content}
        glows={<Glow color={colors.pinkGlow} size={300} style={{ top: -80, right: -100 }} />}
      >
        <Logo />

        <View style={styles.header}>
          <Title>Bem-vindo!</Title>
          <Paragraph muted>Use o usuário e a senha do Wi-Fi do seu roteador para acessar.</Paragraph>
        </View>

        {sessionExpired ? (
          <Notice icon="clock" color={colors.warn}>
            Sua sessão expirou. Entre novamente com o usuário e a senha do Wi-Fi.
          </Notice>
        ) : null}

        <View style={styles.form}>
          <View>
            <Text style={styles.label}>Usuário</Text>
            <TextInput
              style={[styles.input, focusedField === 'user' && styles.inputFocused]}
              value={wifiUsername}
              onChangeText={setWifiUsername}
              onFocus={() => setFocusedField('user')}
              onBlur={() => setFocusedField(null)}
              placeholder="Ex.: joao.silva"
              placeholderTextColor={colors.dim}
              autoCapitalize="none"
              autoCorrect={false}
              textContentType="username"
              returnKeyType="next"
              keyboardAppearance="dark"
            />
          </View>

          <View>
            <Text style={styles.label}>Senha</Text>
            <TextInput
              style={[styles.input, focusedField === 'pass' && styles.inputFocused]}
              value={wifiPassword}
              onChangeText={setWifiPassword}
              onFocus={() => setFocusedField('pass')}
              onBlur={() => setFocusedField(null)}
              placeholder="••••••••"
              placeholderTextColor={colors.dim}
              secureTextEntry
              autoCapitalize="none"
              textContentType="password"
              returnKeyType="done"
              keyboardAppearance="dark"
              onSubmitEditing={canSubmit ? handleLogin : undefined}
            />
          </View>

          {errorMessage ? <Text style={styles.error}>{errorMessage}</Text> : null}
        </View>

        <Button title="Entrar" onPress={handleLogin} disabled={!canSubmit} loading={isSubmitting} />

        <Notice icon="smartphone">
          O seu aparelho será identificado automaticamente para que o provedor saiba de onde veio o
          teste.
        </Notice>

        {isDemoMode ? (
          <Notice icon="info" color={colors.warn}>
            Modo demonstração: sem servidor configurado. Qualquer usuário com senha de 4 ou mais
            caracteres entra.
          </Notice>
        ) : null}
      </Screen>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    gap: 24,
  },
  header: {
    gap: 6,
  },
  form: {
    gap: 14,
  },
  label: {
    color: colors.muted,
    fontSize: 12,
    fontFamily: fonts.medium,
    marginBottom: 6,
  },
  input: {
    minHeight: 48,
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: 12,
    paddingHorizontal: 14,
    color: colors.text,
    fontSize: 14,
    fontFamily: fonts.regular,
  },
  inputFocused: {
    borderColor: colors.pink,
  },
  error: {
    color: colors.err,
    fontSize: 13,
    fontFamily: fonts.medium,
  },
});
