import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';

import { Paragraph, StatusBadge } from '../components/ui';
import { colors, radius, spacing } from '../constants/theme';
import { getTestHistory } from '../services/storage';

// Histórico de testes feitos neste aparelho (somente leitura)
export default function HistoryScreen() {
  const router = useRouter();
  const [tests, setTests] = useState([]);

  useFocusEffect(
    useCallback(() => {
      async function loadHistory() {
        setTests(await getTestHistory());
      }
      loadHistory();
    }, []),
  );

  return (
    <FlatList
      style={styles.list}
      contentContainerStyle={styles.content}
      data={tests}
      keyExtractor={(item) => item.id}
      ListEmptyComponent={<Paragraph muted>Nenhum teste feito neste aparelho ainda.</Paragraph>}
      renderItem={({ item }) => (
        <Pressable
          onPress={() => router.push({ pathname: '/result/[id]', params: { id: item.id } })}
          style={({ pressed }) => [styles.item, pressed && styles.itemPressed]}
        >
          <View style={styles.itemHeader}>
            <Text style={styles.date}>{new Date(item.startedAt).toLocaleString('pt-BR')}</Text>
            <StatusBadge status={item.status} />
          </View>
          <Text style={styles.details}>
            Ping {item.pingLatencyMs ?? '–'} ms · Jitter {item.jitterMs ?? '–'} ms · Perda{' '}
            {item.packetLossPercent ?? '–'}%
          </Text>
          <Text style={styles.meta}>
            {item.origin === 'REMOTO' ? 'Pedido pelo provedor' : 'Feito por você'}
            {item.synced ? '' : ' · não enviado'}
          </Text>
        </Pressable>
      )}
    />
  );
}

const styles = StyleSheet.create({
  list: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    padding: spacing.md,
    gap: spacing.sm,
  },
  item: {
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    gap: spacing.xs,
  },
  itemPressed: {
    opacity: 0.8,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  date: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.text,
    flexShrink: 1,
  },
  details: {
    fontSize: 14,
    color: colors.text,
  },
  meta: {
    fontSize: 13,
    color: colors.textMuted,
  },
});
