import { Ionicons } from '@expo/vector-icons';
import React, { memo, useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, Text, View } from 'react-native';

import { hapticLight, hapticLike } from '@/lib/haptics';
import { colors } from '@/lib/theme';
import type { Card } from '@/lib/types';
import { useApp } from '@/state/store';
import { CardBody } from './CardViews';

function RailButton({
  icon,
  label,
  active,
  onPress,
}: {
  icon: React.ComponentProps<typeof Ionicons>['name'];
  label: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={styles.railItem} accessibilityLabel={label} hitSlop={6}>
      <View style={[styles.railBtn, active && { borderColor: colors.gold }]}>
        <Ionicons name={icon} size={26} color={active ? colors.gold : colors.text} />
      </View>
      <Text style={styles.railLabel}>{label}</Text>
    </Pressable>
  );
}

function FeedItemImpl({
  card,
  height,
  active,
  topInset,
  onSkip,
}: {
  card: Card;
  height: number;
  active: boolean;
  topInset: number;
  onSkip: (id: string) => void;
}) {
  const { state, toggleLike, toggleSave } = useApp();
  const liked = state.progress.liked.includes(card.id);
  const saved = state.progress.saved.includes(card.id);

  const fade = useRef(new Animated.Value(active ? 1 : 0.3)).current;
  const scale = useRef(new Animated.Value(active ? 1 : 0.96)).current;

  useEffect(() => {
    if (active) {
      Animated.parallel([
        Animated.timing(fade, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
        Animated.timing(scale, { toValue: 1, duration: 380, easing: Easing.out(Easing.cubic), useNativeDriver: true }),
      ]).start();
    } else {
      fade.setValue(0.3);
      scale.setValue(0.96);
    }
  }, [active, fade, scale]);

  return (
    <View style={{ height }}>
      <Animated.View
        style={[
          styles.content,
          { paddingTop: topInset, opacity: fade, transform: [{ scale }] },
        ]}
      >
        <CardBody card={card} />
      </Animated.View>
      <View style={styles.rail} pointerEvents="box-none">
        <RailButton
          icon={liked ? 'heart' : 'heart-outline'}
          label="Sviđa mi se"
          active={liked}
          onPress={() => {
            hapticLike();
            toggleLike(card.id);
          }}
        />
        <RailButton
          icon={saved ? 'bookmark' : 'bookmark-outline'}
          label="Sačuvaj"
          active={saved}
          onPress={() => {
            hapticLight();
            toggleSave(card.id);
          }}
        />
        <RailButton
          icon="eye-off-outline"
          label="Ne zanima me"
          onPress={() => {
            hapticLight();
            onSkip(card.id);
          }}
        />
      </View>
    </View>
  );
}

export const FeedItem = memo(FeedItemImpl);

const styles = StyleSheet.create({
  content: { flex: 1, paddingLeft: 24, paddingRight: 88, paddingBottom: 28 },
  rail: { position: 'absolute', right: 10, bottom: 36, alignItems: 'center', gap: 18 },
  railItem: { alignItems: 'center', width: 70 },
  railBtn: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.line,
    alignItems: 'center',
    justifyContent: 'center',
  },
  railLabel: { color: colors.muted, fontSize: 10.5, marginTop: 5, textAlign: 'center' },
});
