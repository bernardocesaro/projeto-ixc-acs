import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Button, Card, Paragraph, Screen, Title } from '../components/ui';
import { colors, radius, spacing } from '../constants/theme';
import { useSession } from '../contexts/SessionContext';

// Tela de termos de uso (LGPD).
// Nenhum teste pode ser feito antes de o cliente aceitar estes termos.
export default function TermsScreen() {
  const { acceptTerms } = useSession();
  const [isChecked, setIsChecked] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  async function handleAccept() {
    setIsSaving(true);
    try {
      await acceptTerms();
      // Depois do aceite, o _layout libera a tela de login automaticamente
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <Screen>
      <Title>Antes de começar</Title>
      <Paragraph muted>
        Este app verifica a qualidade da sua internet Wi-Fi e envia o resultado para o seu
        provedor, para que ele possa ajudar você mais rápido quando algo não estiver bem.
      </Paragraph>

      <Card>
        <Text style={styles.sectionTitle}>O que coletamos</Text>
        <Paragraph>
          • Nome da rede Wi-Fi e força do sinal{'\n'}• Velocidade de resposta da internet (ping),
          variação (jitter) e perda de dados{'\n'}• Modelo e sistema do seu aparelho
        </Paragraph>

        <Text style={styles.sectionTitle}>O que NÃO coletamos</Text>
        <Paragraph>
          Não acessamos suas mensagens, fotos, sites visitados ou qualquer conteúdo pessoal.
        </Paragraph>

        <Text style={styles.sectionTitle}>Como usamos</Text>
        <Paragraph>
          Os resultados ficam guardados com o seu provedor e não podem ser alterados depois de
          enviados. Testes pedidos pelo provedor só acontecem com a sua autorização.
        </Paragraph>

        <Text style={styles.sectionTitle}>Seus direitos (LGPD)</Text>
        <Paragraph>
          Você pode pedir ao seu provedor, a qualquer momento, informações sobre os seus dados.
        </Paragraph>
      </Card>

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isChecked }}
        onPress={() => setIsChecked((value) => !value)}
        style={styles.checkRow}
      >
        <View style={[styles.checkbox, isChecked && styles.checkboxChecked]}>
          {isChecked ? <Text style={styles.checkMark}>✓</Text> : null}
        </View>
        <Text style={styles.checkLabel}>Li e aceito os termos de uso e a política de privacidade.</Text>
      </Pressable>

      <Button
        title="Aceitar e continuar"
        onPress={handleAccept}
        disabled={!isChecked}
        loading={isSaving}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.text,
    marginTop: spacing.sm,
  },
  checkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
  },
  checkbox: {
    width: 26,
    height: 26,
    borderRadius: radius.sm - 2,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.surface,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
  },
  checkMark: {
    color: '#fff',
    fontWeight: '700',
  },
  checkLabel: {
    flex: 1,
    fontSize: 15,
    color: colors.text,
  },
});
