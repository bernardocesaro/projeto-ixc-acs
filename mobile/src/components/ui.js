import { Feather } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Defs, RadialGradient, Rect, Stop } from 'react-native-svg';

import { colors, fonts, gradients, radius, spacing, statusStyles } from '../constants/theme';

// Componentes visuais reutilizados pelas telas (mesmo estilo do protótipo e do web)

// ---------- Estrutura da tela ----------

// Brilho circular translúcido no fundo (o "glow" rosa/roxo do protótipo)
export function Glow({ color = colors.purpleGlow, size = 260, style }) {
  const id = `glow-${color.replace(/[^a-z0-9]/gi, '')}-${size}`;
  return (
    <View pointerEvents="none" style={[{ position: 'absolute', width: size, height: size }, style]}>
      <Svg width={size} height={size}>
        <Defs>
          <RadialGradient id={id} cx="50%" cy="50%" r="50%">
            <Stop offset="0" stopColor={color} stopOpacity="1" />
            <Stop offset="1" stopColor={color} stopOpacity="0" />
          </RadialGradient>
        </Defs>
        <Rect width={size} height={size} fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

// Container padrão: fundo escuro, brilhos opcionais e respeito ao notch do iPhone
export function Screen({ children, scroll = true, glows = null, edges = ['top', 'bottom'], contentStyle }) {
  const content = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.screenContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[styles.screenContent, styles.flex, contentStyle]}>{children}</View>
  );

  return (
    <View style={styles.screen}>
      {glows}
      <SafeAreaView style={styles.flex} edges={edges}>
        {content}
      </SafeAreaView>
    </View>
  );
}

// Cabeçalho das telas internas: botão voltar + título + subtítulo
export function Header({ title, subtitle, onBack, right }) {
  return (
    <View style={styles.header}>
      {onBack ? <IconButton icon="chevron-left" onPress={onBack} label="Voltar" /> : null}
      <View style={styles.flex}>
        <Text style={styles.headerTitle}>{title}</Text>
        {subtitle ? <Text style={styles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

// ---------- Marca ----------

// Logo "IXC | ACS" igual ao do web
export function Logo({ size = 'md' }) {
  const scale = { sm: 0.8, md: 1, lg: 1.3 }[size] ?? 1;
  return (
    <View style={styles.logo}>
      <View style={[styles.logoBox, { borderRadius: 8 * scale, paddingHorizontal: 9 * scale, paddingVertical: 5 * scale }]}>
        <Text style={[styles.logoIxc, { fontSize: 14 * scale }]}>IXC</Text>
      </View>
      <View style={[styles.logoDivider, { height: 24 * scale }]} />
      <Text style={[styles.logoAcs, { fontSize: 16 * scale }]}>ACS</Text>
    </View>
  );
}

// ---------- Texto ----------

export function Title({ children, style }) {
  return <Text style={[styles.title, style]}>{children}</Text>;
}

export function Paragraph({ children, muted = false, small = false, style }) {
  return (
    <Text style={[styles.paragraph, muted && styles.muted, small && styles.small, style]}>{children}</Text>
  );
}

export function SectionTitle({ children, action, onAction }) {
  return (
    <View style={styles.sectionRow}>
      <Text style={styles.sectionTitle}>{children}</Text>
      {action ? (
        <Pressable onPress={onAction} accessibilityRole="button">
          <Text style={styles.sectionAction}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

// ---------- Blocos ----------

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// Aviso discreto com ícone (ex.: "Somente leitura · Dados imutáveis")
export function Notice({ icon = 'info', children, color = colors.muted, style }) {
  return (
    <View style={[styles.notice, style]}>
      <Feather name={icon} size={14} color={color} style={styles.noticeIcon} />
      <Text style={[styles.noticeText, { color }]}>{children}</Text>
    </View>
  );
}

// Ícone dentro de um círculo colorido translúcido
export function IconCircle({ icon, color = colors.pink, background = colors.pinkDim, size = 56, bordered = false }) {
  return (
    <View
      style={[
        styles.iconCircle,
        { width: size, height: size, borderRadius: size / 2, backgroundColor: background },
        bordered && { borderWidth: 2, borderColor: color },
      ]}
    >
      <Feather name={icon} size={size * 0.48} color={color} />
    </View>
  );
}

// Botão quadrado pequeno com ícone (voltar, notificações...)
export function IconButton({ icon, onPress, label, showDot = false }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [styles.iconButton, pressed && styles.pressed]}
    >
      <Feather name={icon} size={20} color={colors.text} />
      {showDot ? <View style={styles.iconButtonDot} /> : null}
    </Pressable>
  );
}

// ---------- Botões ----------

// variant: "primary" (degradê rosa -> roxo), "secondary" (cinza) ou "outline" (só borda)
export function Button({
  title,
  onPress,
  variant = 'primary',
  icon,
  disabled = false,
  loading = false,
  colorsOverride,
  style,
}) {
  const isDisabled = disabled || loading;
  const isPrimary = variant === 'primary';
  const textColor = isPrimary ? (disabled ? colors.dim : '#fff') : variant === 'outline' ? colors.muted : colors.text;

  const content = loading ? (
    <ActivityIndicator color={textColor} />
  ) : (
    <View style={styles.buttonRow}>
      {icon ? <Feather name={icon} size={18} color={textColor} /> : null}
      <Text style={[styles.buttonText, { color: textColor }]}>{title}</Text>
    </View>
  );

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [styles.buttonBase, pressed && styles.pressed, style]}
    >
      {isPrimary && !disabled ? (
        <LinearGradient
          colors={colorsOverride ?? gradients.primary}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.buttonInner}
        >
          {content}
        </LinearGradient>
      ) : (
        <View
          style={[
            styles.buttonInner,
            isPrimary && styles.buttonDisabled,
            variant === 'secondary' && styles.buttonSecondary,
            variant === 'outline' && styles.buttonOutline,
          ]}
        >
          {content}
        </View>
      )}
    </Pressable>
  );
}

// Caixa de seleção no estilo do protótipo (quadrado rosa com ✓)
export function Checkbox({ checked, onToggle, children }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      onPress={onToggle}
      style={styles.checkRow}
    >
      <View style={[styles.checkbox, checked && styles.checkboxChecked]}>
        {checked ? <Feather name="check" size={13} color="#fff" /> : null}
      </View>
      <Text style={styles.checkLabel}>{children}</Text>
    </Pressable>
  );
}

// ---------- Status e métricas ----------

// Etiqueta de status com bolinha (Estável / Atenção / Crítico), igual à grid do web
export function StatusBadge({ status, large = false }) {
  const style = statusStyles[status] ?? statusStyles.ERRO;
  return (
    <View
      style={[
        styles.badge,
        large && styles.badgeLarge,
        { backgroundColor: style.dim, borderColor: style.border },
      ]}
    >
      <View style={[styles.badgeDot, { backgroundColor: style.color }]} />
      <Text style={[styles.badgeText, large && styles.badgeTextLarge, { color: style.color }]}>
        {large ? `Conexão ${style.label}` : style.label}
      </Text>
    </View>
  );
}

// Quadro de métrica do resultado (rótulo, valor grande e legenda colorida)
export function MetricTile({ label, value, caption, captionColor = colors.muted }) {
  return (
    <View style={styles.metricTile}>
      <Text style={styles.metricLabel}>{label}</Text>
      <Text style={styles.metricValue} numberOfLines={1} adjustsFontSizeToFit>
        {value}
      </Text>
      {caption ? <Text style={[styles.metricCaption, { color: captionColor }]}>{caption}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
    overflow: 'hidden',
  },
  screenContent: {
    flexGrow: 1,
    paddingHorizontal: 20,
    paddingVertical: spacing.md,
    gap: spacing.md,
  },
  pressed: {
    opacity: 0.85,
  },

  // Cabeçalho
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerTitle: {
    color: colors.text,
    fontSize: 18,
    fontFamily: fonts.extrabold,
  },
  headerSubtitle: {
    color: colors.muted,
    fontSize: 12,
    fontFamily: fonts.regular,
  },

  // Logo
  logo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  logoBox: {
    backgroundColor: '#FFFFFF',
  },
  logoIxc: {
    color: '#000000',
    fontFamily: fonts.black,
  },
  logoDivider: {
    borderLeftWidth: 2,
    borderLeftColor: colors.pink,
  },
  logoAcs: {
    color: colors.text,
    fontFamily: fonts.extrabold,
    letterSpacing: 2,
  },

  // Texto
  title: {
    color: colors.text,
    fontSize: 26,
    lineHeight: 32,
    fontFamily: fonts.extrabold,
  },
  paragraph: {
    color: colors.text,
    fontSize: 14,
    lineHeight: 21,
    fontFamily: fonts.regular,
  },
  muted: {
    color: colors.muted,
  },
  small: {
    fontSize: 12,
    lineHeight: 18,
  },
  sectionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  sectionTitle: {
    color: colors.text,
    fontSize: 14,
    fontFamily: fonts.bold,
  },
  sectionAction: {
    color: colors.pink,
    fontSize: 12,
    fontFamily: fonts.semibold,
  },

  // Blocos
  card: {
    backgroundColor: colors.s2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.sm,
  },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    backgroundColor: colors.s2,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  noticeIcon: {
    marginTop: 2,
  },
  noticeText: {
    flex: 1,
    fontSize: 11,
    lineHeight: 17,
    fontFamily: fonts.regular,
  },
  iconCircle: {
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'center',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: radius.sm,
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconButtonDot: {
    position: 'absolute',
    top: 7,
    right: 7,
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: colors.pink,
    borderWidth: 2,
    borderColor: colors.background,
  },

  // Botões
  buttonBase: {
    borderRadius: radius.md,
    overflow: 'hidden',
  },
  buttonInner: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonDisabled: {
    backgroundColor: colors.s3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonSecondary: {
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: colors.border,
  },
  buttonRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  buttonText: {
    fontSize: 15,
    fontFamily: fonts.bold,
  },

  // Checkbox
  checkRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.dim,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  checkboxChecked: {
    backgroundColor: colors.pink,
    borderColor: colors.pink,
  },
  checkLabel: {
    flex: 1,
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    fontFamily: fonts.regular,
  },

  // Status e métricas
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 6,
    borderRadius: 8,
    borderWidth: 1,
    paddingHorizontal: 10,
    paddingVertical: 3,
  },
  badgeLarge: {
    alignSelf: 'center',
    borderRadius: radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 5,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 11,
    fontFamily: fonts.bold,
  },
  badgeTextLarge: {
    fontSize: 13,
  },
  metricTile: {
    flexBasis: '47%',
    flexGrow: 1,
    backgroundColor: colors.s2,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: 14,
    gap: 2,
  },
  metricLabel: {
    color: colors.muted,
    fontSize: 11,
    fontFamily: fonts.regular,
  },
  metricValue: {
    color: colors.text,
    fontSize: 18,
    fontFamily: fonts.extrabold,
  },
  metricCaption: {
    fontSize: 11,
    fontFamily: fonts.semibold,
  },
});
