import React, { useMemo, useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button, Chip, Screen } from '@/components/ui';
import { colors } from '@/lib/theme';
import { useApp } from '@/state/store';

export default function MaterialScreen() {
  const app = useApp();
  const { state } = app;
  const topics = state.topics;
  const [adding, setAdding] = useState(false);
  const [naslov, setNaslov] = useState('');
  const [tema, setTema] = useState<string | null>(null);
  const [tekst, setTekst] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const counts = useMemo(() => {
    const m: Record<string, number> = {};
    for (const c of state.cards) if (c.materijal) m[c.materijal] = (m[c.materijal] ?? 0) + 1;
    return m;
  }, [state.cards]);

  const canSave = tema && tekst.trim().length >= 80;

  const save = () => {
    if (!tema || !canSave) return;
    app.addMaterial({ naslov, tema, tekst });
    setNaslov('');
    setTekst('');
    setTema(null);
    setAdding(false);
  };

  const run = async (id: string) => {
    setBusy(id);
    setNote(null);
    const n = await app.generate({ materialId: id, count: 10 });
    setBusy(null);
    setNote(n > 0 ? `Dodato ${n} kartica iz materijala.` : null);
  };

  const confirmDelete = (id: string, title: string) =>
    Alert.alert('Obriši materijal', `Obrisati "${title}"? Već napravljene kartice ostaju u feedu.`, [
      { text: 'Odustani', style: 'cancel' },
      { text: 'Obriši', style: 'destructive', onPress: () => app.removeMaterial(id) },
    ]);

  return (
    <Screen title="Materijal">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 40 }}>
          <Text style={styles.lead}>
            Nalepi skriptu ili beleške i dodeli ih temi. Kartice za tu temu će se praviti isključivo iz tog teksta.
          </Text>

          {adding ? (
            <View style={styles.form}>
              <TextInput
                style={styles.input}
                placeholder="Naslov (npr. Predavanje 3, mucanje)"
                placeholderTextColor={colors.muted}
                value={naslov}
                onChangeText={setNaslov}
              />
              <Text style={styles.label}>Tema</Text>
              <View style={styles.chips}>
                {topics.map((t) => (
                  <Chip key={t.name} label={t.name} on={tema === t.name} onPress={() => setTema(t.name)} />
                ))}
              </View>
              <Text style={styles.label}>Tekst</Text>
              <TextInput
                style={[styles.input, { minHeight: 220, textAlignVertical: 'top' }]}
                placeholder="Nalepi tekst ovde (najmanje 80 znakova)"
                placeholderTextColor={colors.muted}
                value={tekst}
                onChangeText={setTekst}
                multiline
              />
              <Text style={styles.count}>{tekst.trim().length} znakova</Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 12 }}>
                <Button label="Odustani" kind="ghost" onPress={() => setAdding(false)} style={{ flex: 1 }} />
                <Button label="Sačuvaj" onPress={save} disabled={!canSave} style={{ flex: 1 }} />
              </View>
            </View>
          ) : (
            <Button label="Dodaj materijal" onPress={() => setAdding(true)} style={{ marginTop: 6 }} />
          )}

          {note ? <Text style={styles.note}>{note}</Text> : null}
          {app.gen.error && busy === null ? <Text style={styles.err}>{app.gen.error}</Text> : null}

          {state.materials.length === 0 && !adding ? (
            <Text style={styles.empty}>Nema materijala. Dodaj prvi da bi kartice pravio iz svoje skripte.</Text>
          ) : null}

          {[...state.materials].reverse().map((m) => (
            <View key={m.id} style={styles.item}>
              <Text style={styles.itemTitle}>{m.naslov}</Text>
              <Text style={styles.itemTema}>{m.tema}</Text>
              <Text style={styles.itemMeta}>
                {m.tekst.length} znakova  ·  napravljeno kartica: {counts[m.id] ?? 0}
              </Text>
              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                <Button
                  label={busy === m.id ? 'Generišem...' : 'Napravi kartice'}
                  onPress={() => void run(m.id)}
                  disabled={busy !== null}
                  style={{ flex: 1, paddingVertical: 11 }}
                />
                <Pressable onPress={() => confirmDelete(m.id, m.naslov)} style={styles.del}>
                  <Text style={styles.delText}>Obriši</Text>
                </Pressable>
              </View>
            </View>
          ))}
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  lead: { color: colors.muted, fontSize: 15, lineHeight: 22, marginBottom: 16 },
  form: { backgroundColor: colors.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: colors.line },
  input: {
    backgroundColor: colors.bg,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
  },
  label: { color: colors.gold, fontSize: 12, fontWeight: '700', letterSpacing: 1.6, marginTop: 16, marginBottom: 8 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', rowGap: 8 },
  count: { color: colors.muted, fontSize: 12, marginTop: 6, textAlign: 'right' },
  note: { color: colors.gold, fontSize: 14, marginTop: 14 },
  err: { color: colors.danger, fontSize: 14, marginTop: 14, lineHeight: 20 },
  empty: { color: colors.muted, fontSize: 15, marginTop: 28, textAlign: 'center' },
  item: { backgroundColor: colors.card, borderRadius: 16, padding: 18, marginTop: 14, borderWidth: 1, borderColor: colors.line },
  itemTitle: { color: colors.text, fontSize: 18, fontWeight: '700' },
  itemTema: { color: colors.gold, fontSize: 13, marginTop: 4 },
  itemMeta: { color: colors.muted, fontSize: 13, marginTop: 8 },
  del: { paddingHorizontal: 18, justifyContent: 'center', borderRadius: 12, borderWidth: 1, borderColor: colors.line },
  delText: { color: colors.muted, fontSize: 14 },
});
