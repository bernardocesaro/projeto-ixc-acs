// Tema visual do app: mesmas cores do protótipo do Figma e do dashboard web
// (frontend-web/css/style.css), para que app e web pareçam o mesmo produto.
export const colors = {
  background: '#080B18',
  surface: '#0D1120',
  s2: '#131826',
  s3: '#1B2240',

  pink: '#E91E8C',
  pinkDim: 'rgba(233,30,140,0.18)',
  pinkGlow: 'rgba(233,30,140,0.30)',
  purple: '#7B3FCE',
  purpleDim: 'rgba(123,63,206,0.18)',
  purpleGlow: 'rgba(123,63,206,0.30)',

  text: '#FFFFFF',
  muted: '#8B9CC8',
  dim: '#3D4F72',
  border: 'rgba(255,255,255,0.07)',
  borderLight: 'rgba(255,255,255,0.12)',

  ok: '#00D68F',
  okDim: 'rgba(0,214,143,0.14)',
  okBorder: 'rgba(0,214,143,0.25)',
  warn: '#FFB020',
  warnDim: 'rgba(255,176,32,0.14)',
  warnBorder: 'rgba(255,176,32,0.25)',
  err: '#FF4D4D',
  errDim: 'rgba(255,77,77,0.14)',
  errBorder: 'rgba(255,77,77,0.25)',
};

// Degradê do botão principal (rosa -> roxo, 135 graus)
export const gradients = {
  primary: [colors.pink, colors.purple],
  remote: [colors.purple, colors.pink],
  card: [colors.s2, colors.s3],
};

// Fonte Inter: no React Native cada peso é uma fonte separada
export const fonts = {
  regular: 'Inter_400Regular',
  medium: 'Inter_500Medium',
  semibold: 'Inter_600SemiBold',
  bold: 'Inter_700Bold',
  extrabold: 'Inter_800ExtraBold',
  black: 'Inter_900Black',
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
};

export const radius = {
  sm: 10,
  md: 14,
  lg: 18,
  pill: 999,
};

// Status do teste (enum TestStatus do banco) com os mesmos rótulos da grid do web
export const statusStyles = {
  SUCESSO: { label: 'Estável', color: colors.ok, dim: colors.okDim, border: colors.okBorder, icon: 'check-circle' },
  ALERTA: { label: 'Atenção', color: colors.warn, dim: colors.warnDim, border: colors.warnBorder, icon: 'alert-triangle' },
  FALHA: { label: 'Crítico', color: colors.err, dim: colors.errDim, border: colors.errBorder, icon: 'alert-triangle' },
  ERRO: { label: 'Não concluído', color: colors.muted, dim: colors.s3, border: colors.border, icon: 'x-circle' },
};
