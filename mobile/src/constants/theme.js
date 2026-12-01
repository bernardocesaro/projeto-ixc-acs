// Cores e espaçamentos usados em todas as telas do app
export const colors = {
  primary: '#0B5FFF',
  primaryDark: '#0847C2',
  background: '#F4F6FA',
  surface: '#FFFFFF',
  text: '#1B1F24',
  textMuted: '#5B6573',
  border: '#DDE2EA',
  success: '#1E8E3E',
  warning: '#B26A00',
  danger: '#C5221F',
  neutral: '#6B7280',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
};

// Cor e rótulo de cada status de teste (mesmos valores do enum TestStatus no banco)
export const statusStyles = {
  SUCESSO: { color: colors.success, label: 'Conexão boa' },
  ALERTA: { color: colors.warning, label: 'Conexão instável' },
  FALHA: { color: colors.danger, label: 'Conexão ruim' },
  ERRO: { color: colors.neutral, label: 'Teste não concluído' },
};
