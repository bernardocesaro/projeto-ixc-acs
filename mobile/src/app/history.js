import { Feather } from '@expo/vector-icons';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Header, Notice } from '../components/ui';
import { colors, fonts, radius, spacing, statusStyles } from '../constants/theme';
import { useSession } from '../contexts/SessionContext';
import { getTestHistory } from '../services/storage';
import { formatRelativeDateTime } from '../utils/format';

// Histórico de testes feitos neste aparelho (somente leitura)
export default function HistoryScreen() {
  const router = useRouter();
  const { session } = useSession();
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
    <SafeAreaView style={styles.screen} edges={['top', 'bottom']}>
      <FlatList
        contentContainerStyle={styles.content}
        data={tests}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.listHeader}>
            <Header
              title="Histórico de Testes"
              subtitle={session?.device?.model}
              onBack={() => router.back()}
            />
            <Notice icon="shield">Somente leitura · Dados imutáveis após o envio</Notice>
          </View>
        }
        ListEmptyComponent={<Notice icon="clock">Nenhum teste feito neste aparelho ainda.</Notice>}
        renderItem={({ item }) => <HistoryItem test={item} onPress={() => router.push({ pathname: '/result/[id]', params: { id: item.id } })} />}
      />
    </SafeAreaView>
  );
}

function HistoryItem({ test, onPress }) {
  const style = statusStyles[test.status] ?? statusStyles.ERRO;
  const isRemote = test.origin === 'REMOTO';
  const typeColor = isRemote ? colors.purple : colors.pink;

  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.item, pressed && styles.pressed]}>
      <View style={styles.itemLeft}>
        <View style={[styles.itemIcon, { backgroundColor: style.dim }]}>
          <Feather name={style.icon} size={20} color={style.color} />
        </View>
        <View style={styles.flex}>
          <Text style={styles.itemStatus}>{style.label}</Text>
          <Text style={styles.itemDate}>{formatRelativeDateTime(test.startedAt)}</Text>
          <View style={styles.tags}>
            <View style={[styles.tag, { backgroundColor: isRemote ? colors.purpleDim : colors.pinkDim }]}>
              <Feather name={isRemote ? 'radio' : 'play'} size={9} color={typeColor} />
              <Text style={[styles.tagText, { color: typeColor }]}>{isRemote ? 'Remoto' : 'Manual'}</Text>
            </View>
            {!test.synced ? (
              <View style={[styles.tag, { backgroundColor: colors.warnDim }]}>
                <Feather name="upload-cloud" size={9} color={colors.warn} />
                <Text style={[styles.tagText, { color: colors.warn }]}>Não enviado</Text>
              </View>
            ) : null}
          </View>
        </View>
      </View>
      <View style={styles.itemRight}>
        <Text style={[styles.ping, { color: style.color }]}>
          {test.pingLatencyMs != null ? `${test.pingLatencyMs}ms` : '—'}
        </Text>
        <Text style={styles.pingLabel}>ping</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: colors.background,
  },
  content: {
    paddingHorizontal: 20,
    paddingVertical: spacing.md,
    gap: 10,
  },
  listHeader: {
    gap: spacing.md,
    marginBottom: spacing.sm,
  },
  pressed: {
    opacity: 0.85,
  },
  item: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.s2,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
    padding: 14,
    gap: spacing.sm,
  },
  itemLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemStatus: {
    color: colors.text,
    fontSize: 13,
    fontFamily: fonts.bold,
    marginBottom: 2,
  },
  itemDate: {
    color: colors.muted,
    fontSize: 11,
    fontFamily: fonts.regular,
  },
  tags: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 4,
  },
  tag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 2,
  },
  tagText: {
    fontSize: 10,
    fontFamily: fonts.semibold,
  },
  itemRight: {
    alignItems: 'flex-end',
  },
  ping: {
    fontSize: 16,
    fontFamily: fonts.extrabold,
  },
  pingLabel: {
    color: colors.muted,
    fontSize: 10,
    fontFamily: fonts.regular,
    marginTop: 2,
  },
});
