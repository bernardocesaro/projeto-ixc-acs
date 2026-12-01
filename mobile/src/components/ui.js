import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { colors, radius, spacing, statusStyles } from '../constants/theme';

// Componentes visuais reutilizados pelas telas

// Container padrão de tela, com rolagem e respeitando o notch do iPhone
export function Screen({ children, scroll = true, edges = ['bottom'] }) {
  const content = scroll ? (
    <ScrollView contentContainerStyle={styles.screenContent} keyboardShouldPersistTaps="handled">
      {children}
    </ScrollView>
  ) : (
    <View style={styles.screenContent}>{children}</View>
  );

  return (
    <SafeAreaView style={styles.screen} edges={edges}>
      {content}
    </SafeAreaView>
  );
}

export function Title({ children }) {
  return <Text style={styles.title}>{children}</Text>;
}

export function Paragraph({ children, muted = false }) {
  return <Text style={[styles.paragraph, muted && styles.muted]}>{children}</Text>;
}

export function Card({ children, style }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

// Botão principal (variant="primary") ou secundário (variant="secondary")
export function Button({ title, onPress, variant = 'primary', disabled = false, loading = false }) {
  const isPrimary = variant === 'primary';
  const isDisabled = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        styles.button,
        isPrimary ? styles.buttonPrimary : styles.buttonSecondary,
        pressed && styles.buttonPressed,
        isDisabled && styles.buttonDisabled,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={isPrimary ? '#fff' : colors.primary} />
      ) : (
        <Text style={[styles.buttonText, !isPrimary && styles.buttonTextSecondary]}>{title}</Text>
      )}
    </Pressable>
  );
}

// Selo colorido com o status do teste em linguagem simples
export function StatusBadge({ status }) {
  const style = statusStyles[status] ?? statusStyles.ERRO;
  return (
    <View style={[styles.badge, { backgroundColor: style.color }]}>
      <Text style={styles.badgeText}>{style.label}</Text>
    </View>
  );
}

// Linha "rótulo: valor" usada nos resultados
export function MetricRow({ label, value, hint }) {
  return (
    <View style={styles.metricRow}>
      <View style={styles.metricLabelBox}>
        <Text style={styles.metricLabel}>{label}</Text>
        {hint ? <Text style={styles.metricHint}>{hint}</Text> : null}
      </View>
      <Text style={styles.metricValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  screenContent: {
    flexGrow: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: colors.text,
  },
  paragraph: {
    fontSize: 16,
    lineHeight: 23,
    color: colors.text,
  },
  muted: {
    color: colors.textMuted,
  },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  button: {
    minHeight: 52,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.md,
  },
  buttonPrimary: {
    backgroundColor: colors.primary,
  },
  buttonSecondary: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.primary,
  },
  buttonPressed: {
    opacity: 0.8,
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  buttonTextSecondary: {
    color: colors.primary,
  },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: spacing.sm + 4,
    paddingVertical: spacing.xs,
    borderRadius: 999,
  },
  badgeText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 13,
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
    gap: spacing.md,
  },
  metricLabelBox: {
    flex: 1,
  },
  metricLabel: {
    fontSize: 15,
    color: colors.text,
  },
  metricHint: {
    fontSize: 12,
    color: colors.textMuted,
  },
  metricValue: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.text,
  },
});
