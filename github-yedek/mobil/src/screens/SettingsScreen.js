// Ayarlar ve yedek: özet, yedeği paylaş/yükle, büyük arşivi içe aktar, haritayı sıfırla.
import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import Icon from '../ui/Icon';
import { C, F, R, alpha } from '../ui/theme';
import { Btn, Glass, SectionTitle } from '../ui/kit';
import { trNum } from '../logic/text';
import { useStore, exportBackup, importBackup, importArchive, resetMindMap } from '../logic/store';

function Stat({ icon, color, n, t }) {
  return (
    <View style={[st.stat, { borderColor: alpha(color, 0.35) }]}>
      <View style={[st.statIcon, { backgroundColor: alpha(color, 0.16) }]}><Icon name={icon} size={18} color={color} /></View>
      <Text style={st.statN}>{trNum(n)}</Text>
      <Text style={st.statT}>{t}</Text>
    </View>
  );
}

export default function SettingsScreen({ header }) {
  const S = useStore();
  const [armed, setArmed] = useState(false);
  useEffect(() => { if (!armed) return; const t = setTimeout(() => setArmed(false), 3500); return () => clearTimeout(t); }, [armed]);
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 16 }}>
      {header}
      <Text style={st.h1}>Ayarlar ve yedek</Text>
      <View style={st.stats}>
        <Stat icon="cards" color={C.amber} n={S.savedNotes.length} t="kart" />
        <Stat icon="brain" color={C.primary} n={S.graphData.nodes.length} t="balon" />
        <Stat icon="news" color={C.sky} n={S.readArticleIds.length} t="okunan haber" />
        <Stat icon="star" color={C.pink} n={S.savedIds.length} t="kayıtlı haber" />
      </View>

      <Glass style={st.box}>
        <SectionTitle icon="archive" title="Yedek" color={C.primary} />
        <Text style={st.p}>Kartların, notların, haritan ve kaydettiğin haberler bu cihazda saklanır. Başka bir cihaza ya da web sürümüne geçerken yedek dosyasıyla taşıyabilirsin. Yüklenen yedek mevcut verilerinle birleştirilir; hiçbir şey silinmez.</Text>
        <View style={st.row}>
          <Btn title="Yedeği paylaş" icon="download" flex onPress={exportBackup} />
          <Btn title="Yedeği yükle" icon="folder" variant="ghost" flex onPress={importBackup} />
        </View>
      </Glass>

      <Glass style={st.box}>
        <SectionTitle icon="layers" title="Büyük haber arşivi" color={C.mint} />
        <Text style={st.p}>
          <Text style={{ fontFamily: F.semi, color: C.textDim }}>scripts/norozihin_arsiv.py</Text> betiğinin ürettiği <Text style={{ fontFamily: F.semi, color: C.textDim }}>haberler.js</Text> dosyasını seçersen son 15 yılın haberleri akışa eklenir. Türkçesi olmayan haberler ekranda göründükçe çevrilir.
        </Text>
        {S.ARCHIVE.length > 0 && <Text style={[st.p, { color: C.mint }]}>Yüklü arşiv: {trNum(S.ARCHIVE.length)} haber</Text>}
        <Btn title={S.ARCHIVE.length ? 'Arşivi değiştir' : 'haberler.js dosyasını seç'} icon="archive" variant="soft" color={C.mint} onPress={importArchive} />
      </Glass>

      <Glass style={[st.box, { borderColor: alpha(C.danger, 0.3) }]}>
        <SectionTitle icon="trash" title="Sıfırlama" color={C.rose} />
        <Btn title={armed ? 'Emin misin? Silmek için tekrar bas' : 'Haritayı ve okuma geçmişini sıfırla'} icon="trash" variant="danger"
          onPress={() => { if (!armed) { setArmed(true); return; } setArmed(false); resetMindMap(); }} />
        <Text style={st.small}>Kartların, notların ve kaydettiğin haberler silinmez.</Text>
      </Glass>

      <Text style={st.small}>Haber içerikleri Neuroscience News'e aittir; uygulama özet ve kaynak bağlantısı gösterir. NöroZihin v3.2 · React Native</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  h1: { color: C.text, fontFamily: F.brand, fontSize: 24 },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  stat: { flexBasis: '46%', flexGrow: 1, padding: 14, borderRadius: R.lg, borderWidth: 1, backgroundColor: C.surface, gap: 6 },
  statIcon: { width: 34, height: 34, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  statN: { color: C.text, fontFamily: F.brand, fontSize: 24 },
  statT: { color: C.muted, fontFamily: F.medium, fontSize: 12 },
  box: { padding: 14, gap: 12 },
  p: { color: C.muted, fontFamily: F.regular, fontSize: 12.5, lineHeight: 19 },
  row: { flexDirection: 'row', gap: 8 },
  small: { color: C.faint, fontFamily: F.regular, fontSize: 11.5, lineHeight: 17 },
});
