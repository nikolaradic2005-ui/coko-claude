import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';

import { Button, Screen, Segmented } from '@/components/ui';
import { colors } from '@/lib/theme';
import { MODE_LABEL, type Mode, type ModelId } from '@/lib/types';
import { useApp } from '@/state/store';

const MODELS: Array<{ value: ModelId; label: string }> = [
  { value: 'claude-haiku-5-5', label: 'Haiku 5.5 (jeftin)' },
  { value: 'claude-sonnet-5-5', label: 'Sonnet 5.5' },
];
const MODES = (['fokus', 'mix', 'chill'] as Mode[]).map((m) => ({ value: m, label: MODE_LABEL[m] }));

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

export default function SettingsScreen() {
  const app = useApp();
  const { settings, topics } = app.state;
  const [key, setKey] = useState('');
  const [topic, setTopic] = useState('');
  const [msg, setMsg] = useState<string | null>(null);

  const pct = Math.round(settings.mixRatio * 100);

  const saveKey = async () => {
    if (!key.trim()) return;
    await app.saveKey(key);
    setKey('');
    setMsg('Ključ je sačuvan u sigurnoj memoriji telefona.');
  };

  const confirmReset = () =>
    Alert.alert(
      'Obriši sve podatke',
      'Brišu se sve kartice (i generisane), sačuvano, statistika, težine, materijal, podešavanja i API ključ. Ovo ne može da se poništi.',
      [
        { text: 'Odustani', style: 'cancel' },
        { text: 'Obriši sve', style: 'destructive', onPress: () => void app.resetAll() },
      ],
    );

  return (
    <Screen title="Podešavanja">
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 48 }}>
          <Section title="Anthropic API ključ">
            <Text style={styles.hint}>
              {app.hasKey
                ? `Sačuvan ključ: ${app.keyHint}`
                : 'Nema ključa. Bez njega radi samo 30 početnih kartica.'}
            </Text>
            <TextInput
              style={styles.input}
              placeholder="sk-ant-..."
              placeholderTextColor={colors.muted}
              value={key}
              onChangeText={setKey}
              secureTextEntry
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.row}>
              <Button label="Sačuvaj ključ" onPress={() => void saveKey()} disabled={!key.trim()} style={{ flex: 1 }} />
              {app.hasKey ? (
                <Button label="Ukloni" kind="ghost" onPress={() => void app.clearKey()} style={{ flex: 1 }} />
              ) : null}
            </View>
            {msg ? <Text style={styles.ok}>{msg}</Text> : null}
          </Section>

          <Section title="Model">
            <Segmented options={MODELS} value={settings.model} onChange={app.setModel} />
          </Section>

          <Section title="Generisanje kartica">
            <Text style={styles.hint}>
              Kad u feedu ostane manje od 15 neviđenih kartica, u pozadini se pravi nova tura od 20 (potreban je ključ).
            </Text>
            <Button
              label={app.gen.running ? 'Generišem...' : 'Generiši nove'}
              onPress={() => void app.generate()}
              disabled={app.gen.running}
              style={{ marginTop: 12 }}
            />
            {app.gen.error ? <Text style={styles.err}>{app.gen.error}</Text> : null}
            {!app.gen.error && app.gen.lastAdded > 0 ? (
              <Text style={styles.ok}>Dodato kartica: {app.gen.lastAdded}</Text>
            ) : null}
          </Section>

          <Section title="Režim po defaultu">
            <Segmented options={MODES} value={settings.defaultMode} onChange={app.setDefaultMode} />
            <Text style={styles.hint}>Važi pri sledećem pokretanju aplikacije.</Text>
          </Section>

          <Section title="Odnos u Mix režimu">
            <View style={styles.mixRow}>
              <Pressable style={styles.step} onPress={() => app.setMixRatio(settings.mixRatio - 0.1)}>
                <Text style={styles.stepText}>-</Text>
              </Pressable>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={styles.mixValue}>
                  {pct}% učenje  ·  {100 - pct}% chill
                </Text>
                <View style={styles.mixTrack}>
                  <View style={[styles.mixFill, { width: `${pct}%` }]} />
                </View>
              </View>
              <Pressable style={styles.step} onPress={() => app.setMixRatio(settings.mixRatio + 0.1)}>
                <Text style={styles.stepText}>+</Text>
              </Pressable>
            </View>
          </Section>

          <Section title="Teme za učenje">
            {topics.map((t) => (
              <View key={t.name} style={styles.topic}>
                <Switch
                  value={t.enabled}
                  onValueChange={() => app.toggleTopic(t.name)}
                  trackColor={{ false: colors.line, true: colors.gold }}
                  thumbColor={colors.text}
                />
                <Text style={[styles.topicName, !t.enabled && { color: colors.muted }]}>{t.name}</Text>
                <Pressable
                  hitSlop={8}
                  onPress={() =>
                    Alert.alert('Obriši temu', `Obrisati "${t.name}"? Kartice ove teme neće se više prikazivati.`, [
                      { text: 'Odustani', style: 'cancel' },
                      { text: 'Obriši', style: 'destructive', onPress: () => app.removeTopic(t.name) },
                    ])
                  }
                >
                  <Text style={styles.del}>Obriši</Text>
                </Pressable>
              </View>
            ))}
            <View style={[styles.row, { marginTop: 12 }]}>
              <TextInput
                style={[styles.input, { flex: 1, marginTop: 0 }]}
                placeholder="Nova tema"
                placeholderTextColor={colors.muted}
                value={topic}
                onChangeText={setTopic}
              />
              <Button
                label="Dodaj"
                onPress={() => {
                  if (app.addTopic(topic)) setTopic('');
                }}
                disabled={!topic.trim()}
              />
            </View>
          </Section>

          <Section title="Podaci">
            <Button label="Obriši sve podatke" kind="danger" onPress={confirmReset} />
          </Section>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginBottom: 30 },
  sectionTitle: { color: colors.text, fontSize: 18, fontWeight: '700', marginBottom: 12 },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 20, marginTop: 4 },
  ok: { color: colors.gold, fontSize: 14, marginTop: 10, lineHeight: 20 },
  err: { color: colors.danger, fontSize: 14, marginTop: 10, lineHeight: 20 },
  input: {
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 12,
    padding: 14,
    color: colors.text,
    fontSize: 16,
    marginTop: 12,
  },
  row: { flexDirection: 'row', gap: 10, marginTop: 12, alignItems: 'center' },
  mixRow: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  step: { width: 46, height: 46, borderRadius: 23, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, alignItems: 'center', justifyContent: 'center' },
  stepText: { color: colors.gold, fontSize: 24, fontWeight: '600', marginTop: -2 },
  mixValue: { color: colors.text, fontSize: 15, marginBottom: 8 },
  mixTrack: { alignSelf: 'stretch', height: 6, borderRadius: 3, backgroundColor: colors.card, overflow: 'hidden' },
  mixFill: { height: 6, backgroundColor: colors.gold },
  topic: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8, gap: 12 },
  topicName: { flex: 1, color: colors.text, fontSize: 15, lineHeight: 20 },
  del: { color: colors.muted, fontSize: 13 },
});
