// Haber okuyucu: görsel, haritadaki büyüme, tek cümle, Türkçe özet, kavramlar, makalenin tamamı ve kart çıkarma.
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, Linking, Pressable } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '../ui/Icon';
import { C, F, R, alpha } from '../ui/theme';
import { Sheet, Btn, IconBtn, Tag, Visual, Glass, SectionTitle, Field } from '../ui/kit';
import { NEURO_ONTOLOGY } from '../data/ontology';
import { articleVisualSpec } from '../logic/visual';
import { fmtDate } from '../logic/text';
import {
  useStore, currentArticle, closeReader, stepArticle, navState, toggleSaved, rerollArticleVisual, openVisualStudio,
  loadFullText, toggleFullEn, gtUrl, autoCardFromArticle, saveNoteFromArticle, tTitle, tK,
} from '../logic/store';

export default function ReaderSheet() {
  const S = useStore();
  const art = currentArticle();
  const [front, setFront] = useState('');
  const [back, setBack] = useState('');
  useEffect(() => { setFront(''); setBack(''); }, [S.activeArticleId]);
  if (!art) return null;
  const nav = navState(), saved = S.savedIds.includes(art.id);
  const pending = art.arch && !art.sum && art.enSum;
  const full = S.full.id === art.id ? S.full : { blocks: null, status: '' };
  const concepts = [...art.hubs, ...art.kids].slice(0, 4);

  return (
    <Sheet visible={S.ui.reader} onClose={closeReader} full title="Haber" subtitle={`${fmtDate(art.d)}${art.d ? ' · ' : ''}${art.sec}`} icon="news" scrollKey={art.id}
      headerRight={(
        <View style={{ flexDirection: 'row', gap: 6 }}>
          <IconBtn icon="chevronLeft" size={34} onPress={() => stepArticle(-1)} disabled={!nav.prev} label="Önceki haber" />
          <IconBtn icon="chevronRight" size={34} onPress={() => stepArticle(1)} disabled={!nav.next} label="Sonraki haber" />
          <IconBtn icon="star" size={34} onPress={() => toggleSaved(art.id)} active={saved} fill={saved ? true : 'none'} label={saved ? 'Kayıttan çıkar' : 'Haberi kaydet'} />
        </View>
      )}>
      <Text style={st.h1}>{tTitle(art)}</Text>
      {/* Etiketler */}
      <View style={st.tags}>
        {art.hubs.map(h => <Tag key={h} label={`Ana balon: ${h}`} icon={(NEURO_ONTOLOGY.hubs[h] || {}).icon || 'brain'} color={(NEURO_ONTOLOGY.hubs[h] || {}).color || C.primary} />)}
        {art.kids.map(c => <Tag key={c} label={`Alt balon: ${c}`} icon="link" color={C.mint} />)}
      </View>

      {/* Görsel */}
      <View style={st.visWrap}>
        <Visual spec={articleVisualSpec(art, S.articleVisuals)} radius={R.lg} />
        <View style={st.visBtns}>
          <Btn title="Yeni varyasyon" icon="shuffle" size="sm" variant="ghost" onPress={rerollArticleVisual} style={st.glassBtn} />
          <Btn title="Stüdyoda düzenle" icon="palette" size="sm" variant="studio" onPress={() => openVisualStudio(art.id)} />
        </View>
      </View>

      {/* Haritadaki büyüme */}
      <LinearGradient colors={[alpha(C.primary, 0.22), alpha(C.mint, 0.12)]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={st.growth}>
        <View style={st.growthIcon}><Icon name="sprout" size={20} color={C.mint} /></View>
        <View style={{ flex: 1, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
          {S.growth.map(g => (
            <View key={g.name} style={[st.growPill, g.kind === 'new' && { borderColor: alpha(C.mint, 0.6), backgroundColor: alpha(C.mint, 0.14) }]}>
              <Icon name={g.kind === 'new' ? 'plus' : 'zap'} size={11} color={g.kind === 'new' ? C.mint : C.amber} strokeWidth={2.4} />
              <Text style={st.growText}>{g.kind === 'new' ? 'Yeni balon: ' : ''}<Text style={{ fontFamily: F.bold, color: '#fff' }}>{g.name}</Text>{g.kind === 'grow' ? ` büyüdü (Sv.${g.count})` : ''}</Text>
            </View>
          ))}
        </View>
      </LinearGradient>

      {/* Tek cümlede */}
      <Glass glow={C.amber} style={st.box}>
        <SectionTitle icon="bulb" title="Tek cümlede" color={C.amber} />
        <Text style={st.oneLine}>{tK(art)}</Text>
      </Glass>

      {/* Türkçe özet */}
      <View style={{ gap: 8 }}>
        <SectionTitle icon="note" title="Türkçe özet" color={C.primary} right={pending ? <Text style={st.dim}>çeviri yükleniyor; şimdilik İngilizcesi</Text> : null} />
        <Text style={st.body}>{art.sum || art.enSum || ''}</Text>
      </View>

      {/* Kavramlar */}
      <View style={st.grid}>
        {concepts.map(c => {
          const d = NEURO_ONTOLOGY.hubs[c] || NEURO_ONTOLOGY.children[c];
          const col = d ? d.color : C.mint;
          return (
            <Glass key={c} style={st.concept}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Icon name={NEURO_ONTOLOGY.hubs[c] ? NEURO_ONTOLOGY.hubs[c].icon : 'key'} size={14} color={col} />
                <Text style={[st.conceptTitle, { color: col }]} numberOfLines={1}>{c}</Text>
              </View>
              <Text style={st.conceptText}>{d ? d.desc : ''}</Text>
            </Glass>
          );
        })}
      </View>

      {/* Orijinal başlık */}
      <View style={st.orig}>
        <Text style={st.origHead}>Orijinal başlık</Text>
        <Text style={st.origTitle}>“{art.en}”</Text>
        {!!art.enSum && <Text style={st.dimText}>{art.enSum}</Text>}
      </View>

      {/* Makalenin tamamı */}
      <Glass style={[st.box, { borderColor: alpha(C.primary, 0.35) }]}>
        <SectionTitle icon="book" title="Makalenin tamamı" color={C.primary} />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
          {!full.done && <Btn title="Tam metni Türkçe oku" icon="book" size="sm" onPress={loadFullText} busy={full.loading} />}
          <Btn title="Google Çeviri ile aç" icon="external" size="sm" variant="ghost" onPress={() => Linking.openURL(gtUrl(art.url))} />
        </View>
        {!!full.status && <Text style={st.dimText}>{full.status}</Text>}
        {full.blocks && full.blocks.some(b => b.tr) && (
          <Pressable onPress={toggleFullEn} style={{ alignSelf: 'flex-end' }}>
            <Text style={st.link}>{S.full.showEn ? 'İngilizcesini gizle' : 'Her paragrafın altında İngilizcesini göster'}</Text>
          </Pressable>
        )}
        {full.blocks && full.blocks.map((b, i) => {
          const tr = b.tr || b.en, en = S.full.showEn && b.tr ? <Text style={st.enLine}>{'\n'}{b.en}</Text> : null;
          if (b.t === 'h') return <Text key={i} style={st.fullH}>{tr}{en}</Text>;
          if (b.t === 'li') return <View key={i} style={{ flexDirection: 'row', gap: 8 }}><Text style={{ color: C.primary }}>•</Text><Text style={[st.body, { flex: 1 }]}>{tr}{en}</Text></View>;
          return <Text key={i} style={st.body}>{tr}{en}</Text>;
        })}
      </Glass>

      {/* Bilgi kartı */}
      <Glass style={[st.box, { borderColor: alpha(C.amber, 0.3) }]}>
        <SectionTitle icon="pin" title="Bu haberden bilgi kartı çıkar" color={C.amber}
          right={<Btn title="Tek tıkla kart" icon="zap" size="sm" variant="soft" color={C.pink} onPress={autoCardFromArticle} />} />
        <Field value={front} onChangeText={setFront} placeholder="Ön yüz (soru). Boş bırakırsan haberin başlığı yazılır." />
        <Field value={back} onChangeText={setBack} multiline placeholder="Arka yüz (cevap ya da notun). Örn: P2X7 reseptörü nöroinflamasyonu tetikliyor..." />
        <Btn title="Kartı kaydet" icon="cards" variant="amber" onPress={() => { if (saveNoteFromArticle(front, back)) { setFront(''); setBack(''); } }} style={{ alignSelf: 'flex-end' }} />
      </Glass>

      <View style={st.source}>
        <Text style={st.dimText}>Kaynak: <Text style={{ fontFamily: F.bold, color: C.textDim }}>Neuroscience News</Text> · Türkçe çeviri ve özet</Text>
        <Pressable onPress={() => Linking.openURL(art.url)} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Text style={st.link}>Orijinal haberi aç</Text><Icon name="external" size={13} color={C.primary} />
        </Pressable>
      </View>
    </Sheet>
  );
}

const st = StyleSheet.create({
  h1: { color: C.text, fontFamily: F.brand, fontSize: 22, lineHeight: 28 },
  tags: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  visWrap: { borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: C.border },
  visBtns: { position: 'absolute', top: 8, right: 8, flexDirection: 'row', gap: 6 },
  glassBtn: { backgroundColor: 'rgba(5,3,18,0.6)' },
  growth: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.lg, borderWidth: 1, borderColor: alpha(C.primary, 0.3) },
  growthIcon: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(C.mint, 0.14) },
  growPill: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999, borderWidth: 1, borderColor: alpha(C.amber, 0.4), backgroundColor: alpha(C.amber, 0.1) },
  growText: { color: C.textDim, fontFamily: F.medium, fontSize: 11.5 },
  box: { padding: 14, gap: 10 },
  oneLine: { color: C.text, fontFamily: F.semi, fontSize: 15.5, lineHeight: 22 },
  body: { color: C.textDim, fontFamily: F.regular, fontSize: 14, lineHeight: 21 },
  dim: { color: C.faint, fontFamily: F.regular, fontSize: 10.5, flexShrink: 1 },
  dimText: { color: C.muted, fontFamily: F.regular, fontSize: 12, lineHeight: 17 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  concept: { flexGrow: 1, flexBasis: '45%', padding: 12, gap: 4, borderRadius: R.md },
  conceptTitle: { fontFamily: F.bold, fontSize: 12.5, flexShrink: 1 },
  conceptText: { color: C.muted, fontFamily: F.regular, fontSize: 12, lineHeight: 17 },
  orig: { padding: 12, borderRadius: R.md, backgroundColor: 'rgba(0,0,0,0.25)', borderWidth: 1, borderColor: C.border, gap: 4 },
  origHead: { color: C.textDim, fontFamily: F.semi, fontSize: 12 },
  origTitle: { color: '#c4b5fd', fontFamily: F.medium, fontStyle: 'italic', fontSize: 13 },
  link: { color: C.primary, fontFamily: F.semi, fontSize: 12, textDecorationLine: 'underline' },
  fullH: { color: C.text, fontFamily: F.bold, fontSize: 15, paddingTop: 6 },
  enLine: { color: C.faint, fontFamily: F.regular, fontSize: 12 },
  source: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', gap: 8, paddingTop: 12, borderTopWidth: 1, borderTopColor: C.border },
});
