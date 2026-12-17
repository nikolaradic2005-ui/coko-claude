import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  AppState as RNAppState,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, Segmented } from '@/components/ui';
import { FeedItem } from '@/components/FeedItem';
import { computeStreak, DAILY_GOAL, dayKey, pickNext } from '@/lib/logic';
import { colors } from '@/lib/theme';
import { MODE_LABEL, type Mode } from '@/lib/types';
import { useApp } from '@/state/store';

interface Item {
  key: string;
  id: string;
}

const BUFFER = 3;
const MODES: Array<{ value: Mode; label: string }> = (['fokus', 'mix', 'chill'] as Mode[]).map((m) => ({
  value: m,
  label: MODE_LABEL[m],
}));
interface ViewToken {
  index?: number | null;
  isViewable: boolean;
}
const VIEWABILITY = { itemVisiblePercentThreshold: 70 };

export default function FeedScreen() {
  const app = useApp();
  const insets = useSafeAreaInsets();
  const [height, setHeight] = useState(0);
  const [items, setItems] = useState<Item[]>([]);
  const [active, setActive] = useState(0);
  const listRef = useRef<FlatList<Item>>(null);

  const itemsRef = useRef<Item[]>([]);
  const activeRef = useRef(0);
  const counter = useRef(0);
  const current = useRef<{ key: string; id: string; start: number | null } | null>(null);
  const focused = useRef(true);

  const cardsById = useMemo(() => new Map(app.state.cards.map((c) => [c.id, c])), [app.state.cards]);

  /* ----- dodavanje kartica u feed ----- */
  const append = useCallback(
    (n: number) => {
      const st = app.getState();
      const list = [...itemsRef.current];
      for (let i = 0; i < n; i++) {
        const ahead = list.length - 1 - activeRef.current;
        const pos = st.progress.served + Math.max(0, ahead) + 1;
        const recent = list.slice(-8).map((x) => x.id);
        const card = pickNext(st, app.mode, pos, recent);
        if (!card) break;
        list.push({ key: `${card.id}#${counter.current++}`, id: card.id });
      }
      if (list.length !== itemsRef.current.length) {
        itemsRef.current = list;
        setItems(list);
      }
    },
    [app],
  );

  const ensureBuffer = useCallback(() => {
    const need = BUFFER - (itemsRef.current.length - 1 - activeRef.current);
    if (need > 0) append(need);
  }, [append]);

  /* ----- dwell (koliko sekundi gledam karticu) ----- */
  const finishDwell = useCallback(() => {
    const cur = current.current;
    if (cur && cur.start != null) {
      app.recordDwell(cur.id, (Date.now() - cur.start) / 1000);
      cur.start = null;
    }
  }, [app]);

  const resumeDwell = useCallback(() => {
    if (current.current && focused.current) current.current.start = Date.now();
  }, []);

  const activate = useCallback(
    (index: number) => {
      const item = itemsRef.current[index];
      if (!item || current.current?.key === item.key) return;
      finishDwell();
      current.current = { key: item.key, id: item.id, start: focused.current ? Date.now() : null };
      activeRef.current = index;
      setActive(index);
      app.recordActivation(item.id);
      ensureBuffer();
    },
    [app, ensureBuffer, finishDwell],
  );

  const activateRef = useRef(activate);
  activateRef.current = activate;
  const onViewable = useRef(({ viewableItems }: { viewableItems: ViewToken[] }) => {
    const v = viewableItems.find((x) => x.isViewable && x.index != null);
    if (v && v.index != null) activateRef.current(v.index);
  }).current;

  /* ----- start i promena režima ----- */
  const modeKey = useRef<string | null>(null);
  useEffect(() => {
    if (!app.ready) return;
    const key = app.mode;
    if (modeKey.current === key) return;
    const first = modeKey.current === null;
    modeKey.current = key;
    if (!first) finishDwell();
    current.current = null;
    itemsRef.current = [];
    activeRef.current = 0;
    setItems([]);
    setActive(0);
    append(BUFFER + 1);
    if (!first) listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, [app.ready, app.mode, append, finishDwell]);

  // nema kartica -> pokušaj ponovo kad stignu nove
  useEffect(() => {
    if (app.ready && items.length === 0 && app.state.cards.length > 0) append(BUFFER + 1);
  }, [app.ready, items.length, app.state.cards.length, append]);

  /* ----- fokus ekrana i app state ----- */
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      resumeDwell();
      return () => {
        finishDwell();
        focused.current = false;
      };
    }, [finishDwell, resumeDwell]),
  );

  useEffect(() => {
    const sub = RNAppState.addEventListener('change', (st) => {
      if (st === 'active') resumeDwell();
      else finishDwell();
    });
    return () => sub.remove();
  }, [finishDwell, resumeDwell]);

  /* ----- preskok ----- */
  const onSkip = useCallback(
    (id: string) => {
      app.skip(id);
      ensureBuffer();
      const next = activeRef.current + 1;
      if (next < itemsRef.current.length) {
        listRef.current?.scrollToIndex({ index: next, animated: true });
      }
    },
    [app, ensureBuffer],
  );

  const renderItem = useCallback(
    ({ item, index }: { item: Item; index: number }) => {
      const card = cardsById.get(item.id);
      if (!card) return <View style={{ height }} />;
      return (
        <FeedItem
          card={card}
          height={height}
          active={index === active}
          topInset={insets.top + 124}
          onSkip={onSkip}
        />
      );
    },
    [cardsById, height, active, insets.top, onSkip],
  );

  /* ----- zaglavlje ----- */
  const streak = computeStreak(app.state.progress.daily);
  const today = app.state.progress.daily[dayKey()] ?? 0;

  return (
    <View style={styles.root} onLayout={(e) => setHeight(e.nativeEvent.layout.height)}>
      {height > 0 && items.length > 0 ? (
        <FlatList
          ref={listRef}
          data={items}
          keyExtractor={(i) => i.key}
          renderItem={renderItem}
          extraData={active}
          pagingEnabled
          decelerationRate="fast"
          showsVerticalScrollIndicator={false}
          getItemLayout={(_, index) => ({ length: height, offset: height * index, index })}
          onViewableItemsChanged={onViewable}
          viewabilityConfig={VIEWABILITY}
          windowSize={5}
          initialNumToRender={2}
          maxToRenderPerBatch={2}
          onEndReachedThreshold={1}
          onEndReached={ensureBuffer}
        />
      ) : app.ready && height > 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Nema kartica za ovaj režim</Text>
          <Text style={styles.emptyText}>
            Promeni režim, uključi neku temu u Podešavanjima ili generiši nove kartice.
          </Text>
          <Button label="Generiši nove" onPress={() => void app.generate()} style={{ marginTop: 20 }} />
        </View>
      ) : (
        <ActivityIndicator color={colors.gold} style={{ marginTop: 120 }} />
      )}

      <View style={[styles.top, { paddingTop: insets.top + 10 }]} pointerEvents="box-none">
        <View style={styles.topRow}>
          <View style={styles.streak}>
            <Ionicons name="flame-outline" size={16} color={colors.gold} />
            <Text style={styles.streakNum}>{streak}</Text>
            <Text style={styles.streakSub}>
              {today >= DAILY_GOAL ? 'cilj ispunjen' : `danas ${today}/${DAILY_GOAL}`}
            </Text>
          </View>
          <Pressable
            style={[styles.gen, app.gen.running && { opacity: 0.6 }]}
            disabled={app.gen.running}
            onPress={() => void app.generate()}
            accessibilityLabel="Generiši nove kartice"
          >
            {app.gen.running ? (
              <ActivityIndicator size="small" color={colors.gold} />
            ) : (
              <Ionicons name="sparkles-outline" size={15} color={colors.gold} />
            )}
            <Text style={styles.genText}>{app.gen.running ? 'Generišem' : 'Generiši nove'}</Text>
          </Pressable>
        </View>
        <Segmented options={MODES} value={app.mode} onChange={app.setMode} style={{ marginTop: 10 }} />
        {app.gen.error ? (
          <Pressable onPress={() => router.push('/settings')}>
            <Text style={styles.error}>{app.gen.error}</Text>
          </Pressable>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  top: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 16,
    paddingBottom: 12,
    backgroundColor: 'rgba(11,11,12,0.94)',
  },
  topRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  streak: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  streakNum: { color: colors.text, fontSize: 16, fontWeight: '700' },
  streakSub: { color: colors.muted, fontSize: 12 },
  gen: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
  },
  genText: { color: colors.gold, fontSize: 12.5, fontWeight: '600' },
  error: { color: colors.danger, fontSize: 12.5, marginTop: 8, lineHeight: 17 },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 32 },
  emptyTitle: { color: colors.text, fontSize: 24, fontWeight: '700', textAlign: 'center' },
  emptyText: { color: colors.muted, fontSize: 16, lineHeight: 24, textAlign: 'center', marginTop: 10 },
});
