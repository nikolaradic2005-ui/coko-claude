import React, { useRef, useState } from 'react';
import { Animated, Easing, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { hapticCorrect, hapticLight, hapticWrong } from '@/lib/haptics';
import { colors, type } from '@/lib/theme';
import { TYPE_LABEL, type Card } from '@/lib/types';
import { useApp } from '@/state/store';

/** Skrol samo kad sadržaj ne staje u karticu (da ne smeta vertikalnom paging-u). */
function Fit({ children }: { children: React.ReactNode }) {
  const [h, setH] = useState(0);
  const [c, setC] = useState(0);
  return (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, justifyContent: 'center' }}
      onLayout={(e) => setH(e.nativeEvent.layout.height)}
      onContentSizeChange={(_, ch) => setC(ch)}
      scrollEnabled={c > h + 2}
      nestedScrollEnabled
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

function Meta({ card }: { card: Card }) {
  return (
    <View style={s.meta}>
      <Text style={s.kind}>{TYPE_LABEL[card.tip].toUpperCase()}</Text>
      <Text style={s.tema} numberOfLines={2}>
        {card.tema}
      </Text>
      {card.proveri ? <Text style={s.check}>AI, proveri u literaturi</Text> : null}
    </View>
  );
}

function bodySize(text: string) {
  return text.length > 520 ? 16 : text.length > 400 ? 17 : type.body;
}

/* ------------------------------ lekcija ------------------------------ */

function Lesson({ card }: { card: Card }) {
  const size = bodySize(card.tekst + (card.primer ?? ''));
  return (
    <>
      <Meta card={card} />
      <Fit>
        <Text style={s.title}>{card.naslov}</Text>
        <Text style={[s.body, { fontSize: size, lineHeight: size * 1.55 }]}>{card.tekst}</Text>
        {card.primer ? (
          <View style={s.box}>
            <Text style={s.boxLabel}>PRIMER IZ PRAKSE</Text>
            <Text style={[s.boxText, { fontSize: size - 1, lineHeight: (size - 1) * 1.5 }]}>
              {card.primer}
            </Text>
          </View>
        ) : null}
      </Fit>
    </>
  );
}

/* ------------------------------ pojam dana ------------------------------ */

function Term({ card }: { card: Card }) {
  return (
    <>
      <Meta card={card} />
      <Fit>
        <Text style={s.title}>{card.naslov}</Text>
        <Text style={s.label}>DEFINICIJA</Text>
        <Text style={[s.body, { marginTop: 6 }]}>{card.tekst}</Text>
        {card.primer ? (
          <View style={s.box}>
            <Text style={s.boxLabel}>U KOM KONTEKSTU SE KORISTI</Text>
            <Text style={s.boxText}>{card.primer}</Text>
          </View>
        ) : null}
      </Fit>
    </>
  );
}

/* ------------------------------ kviz ------------------------------ */

function Quiz({ card }: { card: Card }) {
  const { answer } = useApp();
  const [picked, setPicked] = useState<number | null>(null);
  const answers = card.odgovori ?? [];
  const correct = card.tacan ?? 0;

  const onPick = (i: number) => {
    if (picked !== null) return;
    setPicked(i);
    const ok = i === correct;
    if (ok) hapticCorrect();
    else hapticWrong();
    answer(card.id, ok);
  };

  return (
    <>
      <Meta card={card} />
      <Fit>
        <Text style={[s.title, { fontSize: 26, lineHeight: 34 }]}>{card.pitanje}</Text>
        <View style={{ marginTop: 20 }}>
          {answers.map((a, i) => {
            const done = picked !== null;
            const isRight = i === correct;
            const isPicked = i === picked;
            return (
              <Pressable
                key={i}
                onPress={() => onPick(i)}
                style={[
                  s.opt,
                  done && isRight && { borderColor: colors.gold, backgroundColor: 'rgba(201,164,92,0.12)' },
                  done && isPicked && !isRight && { borderColor: colors.danger, backgroundColor: 'rgba(181,82,75,0.12)' },
                  done && !isRight && !isPicked && { opacity: 0.45 },
                ]}
              >
                <Text style={s.optLetter}>{String.fromCharCode(65 + i)}</Text>
                <Text style={s.optText}>{a}</Text>
              </Pressable>
            );
          })}
        </View>
        {picked !== null ? (
          <View style={{ marginTop: 6 }}>
            <Text style={[s.verdict, { color: picked === correct ? colors.gold : colors.danger }]}>
              {picked === correct ? 'Tačno' : 'Netačno'}
            </Text>
            {card.objasnjenje ? <Text style={s.explain}>{card.objasnjenje}</Text> : null}
            {picked !== correct ? (
              <Text style={s.hint}>Ova kartica će se vratiti u feed.</Text>
            ) : null}
          </View>
        ) : null}
      </Fit>
    </>
  );
}

/* ------------------------------ flash ------------------------------ */

function Flash({ card }: { card: Card }) {
  const { answer } = useApp();
  const flip = useRef(new Animated.Value(0)).current;
  const [flipped, setFlipped] = useState(false);
  const [result, setResult] = useState<null | boolean>(null);

  const toggle = () => {
    hapticLight();
    Animated.timing(flip, {
      toValue: flipped ? 0 : 1,
      duration: 420,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
    setFlipped(!flipped);
  };

  const rate = (known: boolean) => {
    if (result !== null) return;
    setResult(known);
    if (known) hapticCorrect();
    else hapticWrong();
    answer(card.id, known);
  };

  const front = flip.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const back = flip.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });

  return (
    <>
      <Meta card={card} />
      <View style={{ flex: 1, justifyContent: 'center' }}>
        <Pressable onPress={toggle} style={s.flashWrap}>
          <Animated.View
            style={[s.flashFace, { transform: [{ perspective: 1200 }, { rotateY: front }] }]}
          >
            <Text style={s.label}>POJAM</Text>
            <Text style={[s.title, { textAlign: 'center', marginTop: 14 }]}>{card.prednja}</Text>
            <Text style={s.tap}>Tapni da okreneš</Text>
          </Animated.View>
          <Animated.View
            style={[
              s.flashFace,
              StyleSheet.absoluteFill,
              { transform: [{ perspective: 1200 }, { rotateY: back }] },
            ]}
          >
            <Text style={s.label}>DEFINICIJA</Text>
            <Text style={[s.body, { textAlign: 'center', marginTop: 14 }]}>{card.zadnja}</Text>
          </Animated.View>
        </Pressable>
        <View style={s.rate}>
          {flipped && result === null ? (
            <>
              <Pressable style={[s.rateBtn, { borderColor: colors.danger }]} onPress={() => rate(false)}>
                <Text style={[s.rateText, { color: colors.danger }]}>Ne znam</Text>
              </Pressable>
              <Pressable style={[s.rateBtn, { borderColor: colors.gold }]} onPress={() => rate(true)}>
                <Text style={[s.rateText, { color: colors.gold }]}>Znam</Text>
              </Pressable>
            </>
          ) : result !== null ? (
            <Text style={s.hint}>
              {result ? 'Zabeleženo.' : 'Zabeleženo. Vratiće se u feed.'}
            </Text>
          ) : null}
        </View>
      </View>
    </>
  );
}

/* ------------------------------ chill ------------------------------ */

function Chill({ card }: { card: Card }) {
  return (
    <>
      <Meta card={card} />
      <Fit>
        <Text style={s.title}>{card.naslov}</Text>
        <Text style={[s.body, { marginTop: 18, fontSize: bodySize(card.tekst), lineHeight: 29 }]}>
          {card.tekst}
        </Text>
      </Fit>
    </>
  );
}

export function CardBody({ card }: { card: Card }) {
  switch (card.tip) {
    case 'lekcija':
      return <Lesson card={card} />;
    case 'kviz':
      return <Quiz card={card} />;
    case 'flash':
      return <Flash card={card} />;
    case 'pojam_dana':
      return <Term card={card} />;
    default:
      return <Chill card={card} />;
  }
}

const s = StyleSheet.create({
  meta: { marginBottom: 14 },
  kind: { color: colors.gold, fontSize: 12, fontWeight: '700', letterSpacing: 2 },
  tema: { color: colors.muted, fontSize: type.small, marginTop: 4 },
  check: {
    alignSelf: 'flex-start',
    marginTop: 8,
    color: colors.muted,
    fontSize: 11,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  title: { color: colors.text, fontSize: type.title, lineHeight: 38, fontWeight: '700', letterSpacing: -0.4 },
  body: { color: colors.text, fontSize: type.body, lineHeight: 28, marginTop: 18, opacity: 0.92 },
  label: { color: colors.gold, fontSize: 12, fontWeight: '700', letterSpacing: 2, marginTop: 20 },
  box: {
    backgroundColor: colors.card,
    borderRadius: 14,
    padding: 16,
    marginTop: 22,
    borderLeftWidth: 2,
    borderLeftColor: colors.gold,
  },
  boxLabel: { color: colors.gold, fontSize: 11, fontWeight: '700', letterSpacing: 1.6, marginBottom: 8 },
  boxText: { color: colors.text, fontSize: 16, lineHeight: 24, opacity: 0.9 },
  opt: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.card,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: 14,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  optLetter: { color: colors.gold, fontWeight: '700', width: 26, fontSize: 15 },
  optText: { color: colors.text, fontSize: 16, lineHeight: 22, flex: 1 },
  verdict: { fontSize: 20, fontWeight: '700', marginTop: 8 },
  explain: { color: colors.text, fontSize: 16, lineHeight: 24, marginTop: 8, opacity: 0.85 },
  hint: { color: colors.muted, fontSize: 14, marginTop: 8 },
  flashWrap: { height: 300 },
  flashFace: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: colors.card,
    borderRadius: 22,
    borderWidth: 1,
    borderColor: colors.line,
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
    backfaceVisibility: 'hidden',
  },
  tap: { position: 'absolute', bottom: 18, color: colors.muted, fontSize: 13 },
  rate: { height: 70, flexDirection: 'row', gap: 12, marginTop: 20, alignItems: 'center' },
  rateBtn: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 14,
    paddingVertical: 14,
    alignItems: 'center',
    backgroundColor: colors.card,
  },
  rateText: { fontSize: 16, fontWeight: '700' },
});
