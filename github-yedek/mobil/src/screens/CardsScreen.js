// Bilgi kartları: Leitner kutularıyla aralıklı tekrar (Çalış) ve kart listesi (Tüm kartlar).
import React, { useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Animated, ScrollView, useWindowDimensions } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '../ui/Icon';
import { C, F, R, alpha } from '../ui/theme';
import { Btn, Segment, Visual, Field, BoxDots, Glass } from '../ui/kit';
import { articleVisualSpec } from '../logic/visual';
import {
  useStore, isDue, INTERVALS, cardIcon, cardColor, cardFront, dueLabel, startStudy, setFcTab, flipStudy, gradeCard,
  setEditingCard, saveCardEdit, deleteCard,
} from '../logic/store';

/* Çevrilebilen kart: ön yüz / arka yüz, 3B dönüş animasyonu */
function FlipCard({ flipped, onPress, front, back, height, label = 'Kartı çevir' }) {
  const a = useRef(new Animated.Value(flipped ? 1 : 0)).current;
  useEffect(() => { Animated.spring(a, { toValue: flipped ? 1 : 0, useNativeDriver: true, friction: 8, tension: 60 }).start(); }, [flipped, a]);
  const rotF = a.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] });
  const rotB = a.interpolate({ inputRange: [0, 1], outputRange: ['180deg', '360deg'] });
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} style={{ height, width: '100%' }}>
      <Animated.View pointerEvents="none" style={[st.face, { opacity: a.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [1, 1, 0, 0] }), transform: [{ perspective: 1000 }, { rotateY: rotF }] }]}>{front}</Animated.View>
      <Animated.View pointerEvents="none" style={[st.face, { opacity: a.interpolate({ inputRange: [0, 0.5, 0.501, 1], outputRange: [0, 0, 1, 1] }), transform: [{ perspective: 1000 }, { rotateY: rotB }] }]}>{back}</Animated.View>
    </Pressable>
  );
}

function CardTop({ n, articles, articleVisuals, h }) {
  const art = n.artId && articles.find(a => a.id === n.artId);
  if (art) return <View style={{ height: h, overflow: 'hidden' }}><Visual spec={articleVisualSpec(art, articleVisuals)} /></View>;
  return <LinearGradient colors={[cardColor(n), alpha(cardColor(n), 0.2)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: 8 }} />;
}

function Study({ S }) {
  const { height: H } = useWindowDimensions();
  if (!S.savedNotes.length) {
    return (
      <View style={st.center}>
        <View style={st.orb}><Icon name="cards" size={36} gradient={['#fbbf24', '#f472b6']} /></View>
        <Text style={st.bigTitle}>Henüz kartın yok.</Text>
        <Text style={st.dimC}>Bir haberi aç ve <Text style={{ color: C.pink, fontFamily: F.bold }}>Tek tıkla kart</Text> düğmesine bas ya da kendi sorunu ve cevabını yaz.</Text>
      </View>
    );
  }
  const n = S.savedNotes.find(x => x.id === S.studyQueue[S.studyIdx]);
  if (!n) {
    const upcoming = S.savedNotes.filter(x => !isDue(x)).sort((a, b) => a.due - b.due)[0];
    const total = S.studyStats.ok + S.studyStats.hard + S.studyStats.again;
    return (
      <View style={st.center}>
        <View style={st.orb}><Icon name="trophy" size={38} gradient={['#fbbf24', '#f472b6']} /></View>
        <Text style={st.bigTitle}>{total ? 'Bugünlük bu kadar!' : 'Şu an tekrar bekleyen kart yok'}</Text>
        {!!total && (
          <View style={st.statRow}>
            <Stat icon="checkCircle" color={C.mint} n={S.studyStats.ok} t="biliyorum" />
            <Stat icon="thinking" color={C.amber} n={S.studyStats.hard} t="zor" />
            <Stat icon="retry" color={C.rose} n={S.studyStats.again} t="tekrar" />
          </View>
        )}
        {upcoming && <Text style={st.dimC}>Sıradaki tekrar {dueLabel(upcoming)}.</Text>}
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: 8, paddingTop: 6 }}>
          <Btn title="Yine de hepsini karışık çalış" icon="shuffle" onPress={() => startStudy(true)} />
          <Btn title="Tüm kartlara bak" icon="layers" variant="ghost" onPress={() => setFcTab('all')} />
        </View>
      </View>
    );
  }
  const col = cardColor(n);
  const cardH = Math.min(340, H * 0.42);
  return (
    <View style={{ gap: 12 }}>
      <View style={st.progressHead}>
        <Text style={st.dim}>Kart {S.studyIdx + 1} / {S.studyQueue.length}</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}><Text style={st.dim}>Kutu</Text><BoxDots box={n.box || 1} color={C.primary} /></View>
      </View>
      <View style={st.bar}><LinearGradient colors={['#8b7cf6', '#f472b6']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ height: '100%', width: `${Math.round(S.studyIdx / S.studyQueue.length * 100)}%` }} /></View>
      <FlipCard flipped={S.studyFlipped} onPress={flipStudy} height={cardH}
        front={(
          <View style={[st.cardFace, { borderColor: alpha(col, 0.45), shadowColor: col }]}>
            <CardTop n={n} articles={S.articles} articleVisuals={S.articleVisuals} h={110} />
            <View style={{ padding: 18, flex: 1, gap: 10 }}>
              <View style={[st.cardIcon, { backgroundColor: alpha(col, 0.18) }]}><Icon name={cardIcon(n)} size={22} color={col} /></View>
              <ScrollView style={{ flex: 1 }}><Text style={st.front}>{cardFront(n)}</Text></ScrollView>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name="refresh" size={12} color={C.primary} />
                <Text style={st.hint}>Cevabı aklından geçir, sonra karta dokun</Text>
              </View>
            </View>
          </View>
        )}
        back={(
          <LinearGradient colors={['#3a2307', '#1f1408']} style={[st.cardFace, { borderColor: alpha(C.amber, 0.45), padding: 18, gap: 10 }]}>
            <View style={[st.cardIcon, { backgroundColor: alpha(C.amber, 0.18) }]}><Icon name="bulb" size={22} color={C.amber} /></View>
            <ScrollView style={{ flex: 1 }}><Text style={st.back}>{n.text}</Text></ScrollView>
            <View style={st.chips}>{(n.concepts || []).slice(0, 3).map(c => <Text key={c} style={st.chip}>{c}</Text>)}</View>
          </LinearGradient>
        )} />
      <View style={[st.grades, !S.studyFlipped && { opacity: 0 }]} pointerEvents={S.studyFlipped ? 'auto' : 'none'}>
        <Grade icon="retry" color={C.rose} title="Bilmiyorum" sub="birazdan tekrar" onPress={() => gradeCard(0)} />
        <Grade icon="thinking" color={C.amber} title="Zor" sub="yarın" onPress={() => gradeCard(1)} />
        <Grade icon="checkCircle" color={C.mint} title="Biliyorum" sub={`${INTERVALS[n.box || 1]} gün sonra`} onPress={() => gradeCard(2)} />
      </View>
    </View>
  );
}
const Stat = ({ icon, color, n, t }) => (
  <View style={[st.stat, { borderColor: alpha(color, 0.4), backgroundColor: alpha(color, 0.1) }]}>
    <Icon name={icon} size={16} color={color} /><Text style={[st.statN, { color }]}>{n}</Text><Text style={st.dim}>{t}</Text>
  </View>
);
const Grade = ({ icon, color, title, sub, onPress }) => (
  <Pressable onPress={onPress} style={({ pressed }) => [st.grade, { borderColor: alpha(color, 0.45), backgroundColor: alpha(color, pressed ? 0.25 : 0.13) }]}>
    <Icon name={icon} size={22} color={color} />
    <Text style={[st.gradeT, { color }]}>{title}</Text>
    <Text style={st.gradeS}>{sub}</Text>
  </Pressable>
);

function CardItem({ n, S, wide }) {
  const [flip, setFlip] = useState(false);
  const [armed, setArmed] = useState(false);
  const [front, setFront] = useState(cardFront(n));
  const [back, setBack] = useState(n.text);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3000); return () => clearTimeout(t); }, [armed]);
  const col = cardColor(n);
  if (S.editingCard === n.id) {
    return (
      <Glass style={[st.item, wide && st.itemWide, { padding: 12, gap: 10, borderColor: alpha(C.primary, 0.5) }]}>
        <Field label="Ön yüz (soru)" value={front} onChangeText={setFront} />
        <Field label="Arka yüz (cevap)" value={back} onChangeText={setBack} multiline />
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end', gap: 8 }}>
          <Btn title="Vazgeç" size="sm" variant="ghost" onPress={() => setEditingCard(null)} />
          <Btn title="Kaydet" size="sm" icon="check" onPress={() => saveCardEdit(n.id, front, back)} />
        </View>
      </Glass>
    );
  }
  return (
    <View style={[st.item, wide && st.itemWide]}>
      <FlipCard flipped={flip} onPress={() => setFlip(f => !f)} height={170}
        front={(
          <View style={[st.cardFace, { borderRadius: 0, borderWidth: 0 }]}>
            <CardTop n={n} articles={S.articles} articleVisuals={S.articleVisuals} h={56} />
            <View style={{ padding: 12, gap: 6, flex: 1 }}>
              <Icon name={cardIcon(n)} size={18} color={col} />
              <Text style={st.frontSm} numberOfLines={3}>{cardFront(n)}</Text>
            </View>
          </View>
        )}
        back={(
          <LinearGradient colors={['#3a2307', '#1f1408']} style={[st.cardFace, { borderRadius: 0, borderWidth: 0, padding: 12 }]}>
            <ScrollView><Text style={st.backSm}>{n.text}</Text></ScrollView>
          </LinearGradient>
        )} />
      <View style={st.itemFoot}>
        <BoxDots box={n.box || 1} color={col} />
        <Text style={[st.dim, { flex: 1 }]} numberOfLines={1}>{dueLabel(n)}</Text>
        <Pressable onPress={() => { setFront(cardFront(n)); setBack(n.text); setEditingCard(n.id); }} hitSlop={6} style={st.footBtn}>
          <Icon name="edit" size={14} color={C.primary} /><Text style={[st.footText, { color: C.primary }]}>Düzenle</Text>
        </Pressable>
        <Pressable onPress={() => armed ? deleteCard(n.id) : setArmed(true)} hitSlop={6} style={[st.footBtn, armed && { backgroundColor: alpha(C.danger, 0.18) }]}>
          <Icon name="trash" size={14} color={C.rose} /><Text style={[st.footText, { color: C.rose }]}>{armed ? 'Emin misin?' : 'Sil'}</Text>
        </Pressable>
      </View>
    </View>
  );
}

export default function CardsScreen({ header }) {
  const S = useStore();
  const { width } = useWindowDimensions();
  const due = S.savedNotes.filter(isDue).length;
  const tab = S.savedNotes.length ? S.fcTab : 'study';
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 14 }}>
      {header}
      <View style={st.head}>
        <View style={{ flex: 1 }}>
          <Text style={st.h1}>Bilgi kartlarım</Text>
          <Text style={st.dim}>{S.savedNotes.length ? `${S.savedNotes.length} kart · bugün ${due} tekrar` : 'Haberlerden kart çıkardıkça burada birikir'}</Text>
        </View>
      </View>
      <Segment value={tab} onChange={setFcTab} options={[{ value: 'study', label: 'Çalış', icon: 'bulb' }, { value: 'all', label: 'Tüm kartlar', icon: 'layers' }]} />
      {tab === 'study' ? <Study S={S} /> : (
        <View style={st.gridWrap}>
          {S.savedNotes.map(n => <CardItem key={n.id} n={n} S={S} wide={width >= 700} />)}
        </View>
      )}
    </ScrollView>
  );
}

const st = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center' },
  h1: { color: C.text, fontFamily: F.brand, fontSize: 24 },
  dim: { color: C.muted, fontFamily: F.regular, fontSize: 12 },
  dimC: { color: C.muted, fontFamily: F.regular, fontSize: 13, textAlign: 'center', lineHeight: 19 },
  center: { alignItems: 'center', gap: 10, paddingVertical: 36, paddingHorizontal: 12 },
  orb: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(C.amber, 0.1), borderWidth: 1, borderColor: alpha(C.amber, 0.3) },
  bigTitle: { color: C.text, fontFamily: F.brand, fontSize: 19, textAlign: 'center' },
  statRow: { flexDirection: 'row', gap: 8, flexWrap: 'wrap', justifyContent: 'center' },
  stat: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 6, borderRadius: 999, borderWidth: 1 },
  statN: { fontFamily: F.bold, fontSize: 14 },
  progressHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  bar: { height: 6, borderRadius: 3, backgroundColor: C.surfaceHi, overflow: 'hidden' },
  face: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  cardFace: { flex: 1, borderRadius: R.xl, overflow: 'hidden', borderWidth: 1, backgroundColor: '#120d30', shadowOpacity: 0.4, shadowRadius: 20, shadowOffset: { width: 0, height: 10 } },
  cardIcon: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  front: { color: C.text, fontFamily: F.brand, fontSize: 19, lineHeight: 26 },
  back: { color: '#fff7e6', fontFamily: F.regular, fontSize: 15, lineHeight: 23 },
  hint: { color: C.primary, fontFamily: F.medium, fontSize: 11.5 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  chip: { color: '#d9d1ff', backgroundColor: alpha(C.primary, 0.25), fontFamily: F.semi, fontSize: 10.5, paddingHorizontal: 7, paddingVertical: 3, borderRadius: 6, overflow: 'hidden' },
  grades: { flexDirection: 'row', gap: 8 },
  grade: { flex: 1, alignItems: 'center', gap: 3, paddingVertical: 12, borderRadius: R.md, borderWidth: 1 },
  gradeT: { fontFamily: F.bold, fontSize: 12.5 },
  gradeS: { color: C.muted, fontFamily: F.regular, fontSize: 10.5 },
  gridWrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  item: { width: '100%', borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: C.border, backgroundColor: '#120d30' },
  itemWide: { width: '48.5%' },
  frontSm: { color: C.text, fontFamily: F.bold, fontSize: 13.5, lineHeight: 19 },
  backSm: { color: '#fff7e6', fontFamily: F.regular, fontSize: 13, lineHeight: 19 },
  itemFoot: { flexDirection: 'row', alignItems: 'center', gap: 8, paddingHorizontal: 12, paddingVertical: 8, borderTopWidth: 1, borderTopColor: C.border },
  footBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 6, paddingVertical: 4, borderRadius: 8 },
  footText: { fontFamily: F.semi, fontSize: 11.5 },
});
