import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { Button, Card, Checkbox, Glow, IconCircle, Logo, Paragraph, Screen } from '../components/ui';
import { colors, fonts, spacing } from '../constants/theme';
import { useSession } from '../contexts/SessionContext';

// Blocos de texto dos termos (linguagem simples)
const SECTIONS = [
  {
    title: 'Coleta de dados de rede',
    text: 'Para fazer o diagnóstico, o app coleta dados técnicos da sua rede Wi-Fi: força do sinal (dBm), frequência (GHz), tempo de resposta (ping), variação (jitter) e perda de dados. Eles são usados só para análise técnica pelo seu provedor.',
  },
  {
    title: 'Localização',
    text: 'A permissão de localização é usada apenas para o celular informar o nome da rede Wi-Fi. Não guardamos nem enviamos a sua localização, e você pode revogar a permissão nos ajustes do aparelho.',
  },
  {
    title: 'O que não coletamos',
    text: 'Não acessamos mensagens, fotos, sites visitados ou qualquer conteúdo pessoal.',
  },
  {
    title: 'Imutabilidade dos dados',
    text: 'Depois de enviados, os resultados dos testes não podem ser editados ou excluídos, para fins de auditoria, conforme a LGPD. Testes pedidos pelo provedor só acontecem com a sua autorização.',
  },
];

// Tela de termos de uso (LGPD).
// Nenhum teste pode ser feito antes de o cliente aceitar estes termos.
export default function TermsScreen() {
  const { acceptTerms } = useSession();
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedData, setAcceptedData] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const canContinue = acceptedTerms && acceptedData;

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
    <Screen glows={<Glow color={colors.pinkGlow} size={280} style={{ top: -100, right: -100 }} />}>
      <View style={styles.logoRow}>
        <Logo size="sm" />
      </View>

      <View style={styles.header}>
        <IconCircle icon="shield" />
        <Text style={styles.title}>Termos de Uso e Privacidade</Text>
        <Paragraph muted small style={styles.center}>
          Leia e aceite para continuar
        </Paragraph>
      </View>

      {SECTIONS.map((section) => (
        <Card key={section.title}>
          <Text style={styles.sectionTitle}>{section.title}</Text>
          <Paragraph muted small>
            {section.text}
          </Paragraph>
        </Card>
      ))}

      <View style={styles.checks}>
        <Checkbox checked={acceptedTerms} onToggle={() => setAcceptedTerms((value) => !value)}>
          Li e aceito os <Text style={styles.highlight}>Termos de Uso</Text> do serviço
        </Checkbox>
        <Checkbox checked={acceptedData} onToggle={() => setAcceptedData((value) => !value)}>
          Autorizo a <Text style={styles.highlight}>coleta de dados de rede</Text> conforme a LGPD
        </Checkbox>
      </View>

      <Button
        title="Aceitar e continuar"
        icon={canContinue ? 'check' : undefined}
        onPress={handleAccept}
        disabled={!canContinue}
        loading={isSaving}
      />
      {!canContinue ? (
        <Text style={styles.hint}>Marque as duas opções acima para continuar</Text>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  logoRow: {
    alignItems: 'center',
  },
  header: {
    alignItems: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.sm,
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
  sectionTitle: {
    color: colors.text,
    fontSize: 13,
    fontFamily: fonts.bold,
  },
  checks: {
    gap: 14,
    marginTop: spacing.sm,
  },
  highlight: {
    color: colors.pink,
  },
  hint: {
    color: colors.dim,
    fontSize: 11,
    fontFamily: fonts.regular,
    textAlign: 'center',
  },
});
