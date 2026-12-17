import { Ionicons } from '@expo/vector-icons';
import React, { useMemo } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';

import { Bar, Screen } from '@/components/ui';
import { computeStreak, DAILY_GOAL, dayKey, masteredCount, weightOf } from '@/lib/logic';
import { colors } from '@/lib/theme';
import { CHILL_THEMES } from '@/lib/types';
import { useApp } from '@/state/store';

function Tile({ value, label }: { value: string | number; label: string }) {
  return (
    <View style={styles.tile}>
      <Text style={styles.tileValue}>{value}</Text>
      <Text style={styles.tileLabel}>{label}</Text>
    </View>
  );
}

export default function StatsScreen() {
  const { state } = useApp();
  const p = state.progress;
  const streak = computeStreak(p.daily);
  const today = p.daily[dayKey()] ?? 0;
  const total = useMemo(() => Object.values(p.daily).reduce((a, b) => a + b, 0), [p.daily]);

  const quizRows = useMemo(
    () =>
      Object.entries(p.quiz)
        .map(([tema, q]) => ({ tema, ...q, pct: q.total ? q.ok / q.total : 0 }))
        .sort((a, b) => b.total - a.total),
    [p.quiz],
  );
  const quizAll = quizRows.reduce((a, r) => ({ ok: a.ok + r.ok, total: a.total + r.total }), { ok: 0, total: 0 });

  const weightRows = useMemo(() => {
    const names = [...state.topics.map((t) => t.name), ...Object.keys(CHILL_THEMES)];
    return names
      .map((name) => ({ name, w: weightOf(p.weights, name) }))
      .sort((a, b) => b.w - a.w);
  }, [state.topics, p.weights]);

  return (
    <Screen title="Statistika">
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 32 }}>
        <View style={styles.hero}>
          <Ionicons name="flame-outline" size={30} color={colors.gold} />
          <View style={{ marginLeft: 14 }}>
            <Text style={styles.heroNum}>{streak}</Text>
            <Text style={styles.heroLabel}>
              {streak === 1 ? 'dan zaredom' : 'dana zaredom'}  ·  cilj je {DAILY_GOAL} kartica dnevno
            </Text>
          </View>
        </View>

        <View style={styles.tiles}>
          <Tile value={today} label="Danas" />
          <Tile value={total} label="Ukupno" />
          <Tile value={masteredCount(p)} label="Savladano" />
        </View>

        <Text style={styles.section}>Tačnost u kvizovima</Text>
        {quizRows.length === 0 ? (
          <Text style={styles.empty}>Još nema odgovorenih kvizova.</Text>
        ) : (
          <>
            <Text style={styles.sub}>
              Ukupno {Math.round((quizAll.ok / Math.max(1, quizAll.total)) * 100)}% ({quizAll.ok}/{quizAll.total})
            </Text>
            {quizRows.map((r) => (
              <Bar key={r.tema} label={r.tema} ratio={r.pct} value={`${Math.round(r.pct * 100)}%  (${r.ok}/${r.total})`} />
            ))}
          </>
        )}

        <Text style={styles.section}>Težine tema</Text>
        <Text style={styles.sub}>Veća težina znači da ćeš češće videti tu temu. Raspon 0,2 do 3,0.</Text>
        {weightRows.map((r) => (
          <Bar key={r.name} label={r.name} ratio={r.w / 3} value={r.w.toFixed(1).replace('.', ',')} />
        ))}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 18,
    padding: 20,
    borderWidth: 1,
    borderColor: colors.line,
  },
  heroNum: { color: colors.text, fontSize: 44, fontWeight: '700', lineHeight: 48 },
  heroLabel: { color: colors.muted, fontSize: 13 },
  tiles: { flexDirection: 'row', gap: 10, marginTop: 12 },
  tile: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: 16,
    paddingVertical: 18,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.line,
  },
  tileValue: { color: colors.gold, fontSize: 28, fontWeight: '700' },
  tileLabel: { color: colors.muted, fontSize: 13, marginTop: 4 },
  section: { color: colors.text, fontSize: 20, fontWeight: '700', marginTop: 30, marginBottom: 6 },
  sub: { color: colors.muted, fontSize: 13.5, marginBottom: 14, lineHeight: 19 },
  empty: { color: colors.muted, fontSize: 15, marginTop: 6 },
});
