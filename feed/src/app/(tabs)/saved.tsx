import React, { useMemo, useState } from 'react';
import { FlatList, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Chip, Screen } from '@/components/ui';
import { colors } from '@/lib/theme';
import { TYPE_LABEL, type Card } from '@/lib/types';
import { useApp } from '@/state/store';

function preview(c: Card): { head: string; body: string } {
  switch (c.tip) {
    case 'kviz':
      return {
        head: c.pitanje ?? c.naslov,
        body: `Tačan odgovor: ${c.odgovori?.[c.tacan ?? 0] ?? ''}${c.objasnjenje ? `\n\n${c.objasnjenje}` : ''}`,
      };
    case 'flash':
      return { head: c.prednja ?? c.naslov, body: c.zadnja ?? '' };
    default:
      return { head: c.naslov, body: [c.tekst, c.primer].filter(Boolean).join('\n\n') };
  }
}

export default function SavedScreen() {
  const { state, toggleSave } = useApp();
  const [tema, setTema] = useState<string | null>(null);
  const [open, setOpen] = useState<string | null>(null);

  const saved = useMemo(() => {
    const ids = state.progress.saved;
    const byId = new Map(state.cards.map((c) => [c.id, c]));
    return ids.map((id) => byId.get(id)).filter((c): c is Card => !!c).reverse();
  }, [state.cards, state.progress.saved]);

  const themes = useMemo(() => Array.from(new Set(saved.map((c) => c.tema))), [saved]);
  const shown = tema ? saved.filter((c) => c.tema === tema) : saved;

  return (
    <Screen title="Sačuvano">
      {themes.length > 0 ? (
        <View style={{ height: 46 }}>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ alignItems: 'flex-start' }}>
            <Chip label="Sve" on={tema === null} onPress={() => setTema(null)} />
            {themes.map((t) => (
              <Chip key={t} label={t} on={tema === t} onPress={() => setTema(tema === t ? null : t)} />
            ))}
          </ScrollView>
        </View>
      ) : null}
      <FlatList
        data={shown}
        keyExtractor={(c) => c.id}
        contentContainerStyle={{ paddingBottom: 24, flexGrow: 1 }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Ništa još nije sačuvano</Text>
            <Text style={styles.emptyText}>Tapni dugme "Sačuvaj" na kartici u feedu i ona će se pojaviti ovde.</Text>
          </View>
        }
        renderItem={({ item }) => {
          const p = preview(item);
          const expanded = open === item.id;
          return (
            <Pressable style={styles.card} onPress={() => setOpen(expanded ? null : item.id)}>
              <Text style={styles.kind}>
                {TYPE_LABEL[item.tip].toUpperCase()}  ·  <Text style={styles.tema}>{item.tema}</Text>
              </Text>
              <Text style={styles.head}>{p.head}</Text>
              <Text style={styles.body} numberOfLines={expanded ? undefined : 3}>
                {p.body}
              </Text>
              {item.proveri ? <Text style={styles.check}>AI, proveri u literaturi</Text> : null}
              <Pressable onPress={() => toggleSave(item.id)} hitSlop={8} style={{ marginTop: 12 }}>
                <Text style={styles.remove}>Ukloni iz sačuvanog</Text>
              </Pressable>
            </Pressable>
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 18, marginBottom: 12, borderWidth: 1, borderColor: colors.line },
  kind: { color: colors.gold, fontSize: 11, fontWeight: '700', letterSpacing: 1.6 },
  tema: { color: colors.muted, fontWeight: '400', letterSpacing: 0 },
  head: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 8, lineHeight: 26 },
  body: { color: colors.text, opacity: 0.8, fontSize: 15.5, lineHeight: 23, marginTop: 8 },
  check: { color: colors.muted, fontSize: 11, marginTop: 10 },
  remove: { color: colors.muted, fontSize: 13, textDecorationLine: 'underline' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: 24, paddingTop: 80 },
  emptyTitle: { color: colors.text, fontSize: 22, fontWeight: '700' },
  emptyText: { color: colors.muted, fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 8 },
});
