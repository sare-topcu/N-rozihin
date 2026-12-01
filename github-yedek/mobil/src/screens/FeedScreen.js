// Haber akışı: arama, konu çipleri, görünüm/yıl süzgeci, habere göre çizilmiş görselli kartlar.
import React, { memo, useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, FlatList, ScrollView, Pressable, TextInput, StyleSheet } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import Icon from '../ui/Icon';
import { C, F, R, alpha } from '../ui/theme';
import { Btn, Chip, Tag, Visual, Segment, Select, IconBtn } from '../ui/kit';
import { NEURO_ONTOLOGY } from '../data/ontology';
import { articleVisualSpec } from '../logic/visual';
import { fmtDate, fmtDateTime, trNum } from '../logic/text';
import {
  useStore, computeList, filterChips, filterArticles, setQuery, setYear, setView, showMore, readArticle, toggleSaved,
  requestUpdate, searchLiveTopic, autoTranslateVisible, dateRange, tTitle, tK,
} from '../logic/store';

const ArticleCard = memo(function ArticleCard({ art, isRead, isSaved, spec, title, k }) {
  return (
    <View style={[st.card, isRead && st.cardRead]}>
      <Pressable onPress={() => readArticle(art.id)} accessibilityLabel="Haberi aç">
        <Visual spec={spec} />
        <LinearGradient colors={['transparent', 'rgba(10,7,32,0.85)']} style={st.visFade} pointerEvents="none" />
        {isRead && (
          <View style={st.readBadge}><Icon name="check" size={12} color={C.mint} strokeWidth={2.6} /><Text style={st.readBadgeText}>Haritada</Text></View>
        )}
      </Pressable>
      <View style={{ padding: 14, paddingTop: 10, gap: 8 }}>
        <View style={st.metaRow}>
          <Icon name="calendar" size={12} color={C.faint} />
          <Text style={st.meta} numberOfLines={1}>
            {fmtDate(art.d)}{art.d ? ' · ' : ''}{art.sec}
            {art.fresh ? <Text style={{ color: C.sky }}> · yeni eklendi</Text> : null}
            {art.arch && !art.tr ? <Text style={{ color: C.amber }}> · İngilizce</Text> : null}
          </Text>
          <IconBtn icon="star" size={32} onPress={() => toggleSaved(art.id)} active={isSaved} fill={isSaved ? true : 'none'} label={isSaved ? 'Kayıttan çıkar' : 'Haberi kaydet'} />
        </View>
        <Text style={st.title}>{title}</Text>
        <Text style={st.k} numberOfLines={2}>{k}</Text>
        <View style={st.badges}>
          {art.hubs.map(h => { const d = NEURO_ONTOLOGY.hubs[h] || {}; return <Tag key={h} label={h} icon={d.icon || 'brain'} color={d.color || C.primary} />; })}
          {art.kids.map(c => <Tag key={c} label={c} icon="link" color={C.mint} />)}
        </View>
        <Btn title={isRead ? 'Tekrar oku (+1 güçlendir)' : 'Türkçe özeti oku ve haritayı büyüt'} icon={isRead ? 'refresh' : 'sprout'}
          variant={isRead ? 'soft' : 'primary'} onPress={() => readArticle(art.id)} />
      </View>
    </View>
  );
});

export default function FeedScreen({ header }) {
  const S = useStore();
  const { list, shown, more, readSet, savedSet, q } = computeList();
  const chips = filterChips();
  const [text, setText] = useState(S.query);
  const timer = useRef(null);
  const onText = v => { setText(v); clearTimeout(timer.current); timer.current = setTimeout(() => setQuery(v), 200); };

  useEffect(() => { autoTranslateVisible(); }, [shown.length, S.currentFilter, S.query, S.currentYear, S.currentView]);

  const { mn, mx } = dateRange();
  const statusLine = (
    <Text style={st.status}>
      <Text style={{ color: C.text, fontFamily: F.semi }}>{trNum(S.articles.length)} haber</Text>
      {mn ? ` · ${fmtDate(mn)} – ${fmtDate(mx)}` : ''}
      {S.statusNote ? <Text style={{ color: C.amber }}> · {S.statusNote}</Text> : null}
    </Text>
  );

  const olderBtn = <Btn title="Daha eski haberleri getir" icon="chevronsDown" variant="ghost" onPress={() => requestUpdate('older')} busy={S.busy} style={st.dashed} />;

  const top = (
    <View style={{ gap: 12, paddingBottom: 4 }}>
      {header}
      <View style={st.searchRow}>
        <View style={st.search}>
          <Icon name="search" size={16} color={C.muted} />
          <TextInput value={text} onChangeText={onText} onSubmitEditing={() => { setQuery(text); searchLiveTopic(); }} returnKeyType="search"
            placeholder="Ara: uyku, Alzheimer, yapay zeka, dopamin..." placeholderTextColor={C.faint} style={st.searchInput} />
          {!!text && <Pressable onPress={() => onText('')} hitSlop={8}><Icon name="close" size={14} color={C.muted} /></Pressable>}
        </View>
        <Btn title="Sitede ara" icon="globe" size="sm" variant="soft" onPress={() => { setQuery(text); searchLiveTopic(); }} disabled={S.busy} />
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 7, paddingRight: 8 }}>
        {chips.map(c => <Chip key={c.key} label={c.label} icon={c.icon} color={c.color || C.primary} count={c.count} active={S.currentFilter === c.key} onPress={() => filterArticles(c.key)} />)}
      </ScrollView>
      <Segment value={S.currentView} onChange={setView} options={[
        { value: 'ALL', label: 'Tümü', icon: 'layers' },
        { value: 'UNREAD', label: 'Okunmamış', icon: 'eyeOff' },
        { value: 'SAVED', label: 'Kaydettiklerim', icon: 'star', fillOn: true },
      ]} />
      {S.years.length > 0 && (
        <Select label={null} value={S.currentYear} onChange={setYear} icon="calendar"
          options={[{ value: 'ALL', label: 'Tüm yıllar', icon: 'calendar' }, ...S.years.map(y => ({ value: y, label: y, icon: 'calendar' }))]} />
      )}
      {statusLine}
    </View>
  );

  const empty = (
    <View style={{ gap: 10 }}>
      <View style={st.empty}>
        <Icon name={S.currentView === 'SAVED' && !q ? 'star' : S.currentView === 'UNREAD' && !q ? 'trophy' : 'inbox'} size={36} gradient={['#8b7cf6', '#f472b6']} />
        {S.currentView === 'SAVED' && !q ? <Text style={st.emptyText}>Henüz kaydettiğin haber yok. Haber kartlarındaki yıldız işaretiyle kaydedebilirsin.</Text>
          : S.currentView === 'UNREAD' && !q ? <Text style={st.emptyText}>Bu seçimdeki bütün haberleri okumuşsun.</Text>
          : (<>
            <Text style={st.emptyText}>Bu aramaya uyan haber yok.</Text>
            <Btn title="Neuroscience News'te ara" icon="globe" size="sm" onPress={() => { setQuery(text); searchLiveTopic(); }} />
          </>)}
      </View>
      {!(S.currentView === 'SAVED' && !q) && olderBtn}
    </View>
  );

  return (
    <FlatList
      data={shown}
      keyExtractor={a => a.id}
      contentContainerStyle={{ padding: 16, paddingBottom: 120, gap: 14 }}
      ListHeaderComponent={top}
      ListEmptyComponent={empty}
      ListFooterComponent={list.length ? (more > 0 ? <Btn title={`Daha fazla göster (${trNum(more)} haber daha)`} variant="ghost" icon="chevronDown" onPress={showMore} /> : olderBtn) : null}
      initialNumToRender={4}
      windowSize={7}
      maxToRenderPerBatch={4}
      removeClippedSubviews
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) => (
        <ArticleCard art={item} isRead={readSet.has(item.id)} isSaved={savedSet.has(item.id)}
          spec={articleVisualSpec(item, S.articleVisuals)} title={tTitle(item)} k={tK(item)} />
      )}
    />
  );
}

const st = StyleSheet.create({
  card: { borderRadius: R.lg, overflow: 'hidden', backgroundColor: 'rgba(23,18,58,0.78)', borderWidth: 1, borderColor: C.border,
    shadowColor: '#6c5ae6', shadowOpacity: 0.35, shadowRadius: 18, shadowOffset: { width: 0, height: 10 }, elevation: 6 },
  cardRead: { backgroundColor: 'rgba(23,18,58,0.45)', borderColor: alpha(C.mint, 0.22) },
  visFade: { position: 'absolute', left: 0, right: 0, bottom: 0, height: 50 },
  readBadge: { position: 'absolute', top: 10, left: 10, flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(6,30,24,0.8)', borderColor: alpha(C.mint, 0.5), borderWidth: 1, paddingHorizontal: 8, paddingVertical: 4, borderRadius: 999 },
  readBadgeText: { color: C.mint, fontFamily: F.semi, fontSize: 11 },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  meta: { flex: 1, color: C.muted, fontFamily: F.regular, fontSize: 11.5 },
  title: { color: C.text, fontFamily: F.brand, fontSize: 16.5, lineHeight: 22 },
  k: { color: C.textDim, fontFamily: F.regular, fontSize: 13, lineHeight: 19 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginBottom: 4 },
  searchRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  search: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(0,0,0,0.28)', borderWidth: 1, borderColor: C.border, borderRadius: R.md, paddingHorizontal: 12, height: 42 },
  searchInput: { flex: 1, color: C.text, fontFamily: F.regular, fontSize: 13.5, paddingVertical: 0 },
  status: { color: C.muted, fontFamily: F.regular, fontSize: 11.5, lineHeight: 17 },
  dashed: { borderWidth: 1, borderStyle: 'dashed', borderColor: C.borderHi },
  empty: { alignItems: 'center', gap: 10, padding: 24, borderRadius: R.lg, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  emptyText: { color: C.textDim, fontFamily: F.regular, fontSize: 13, textAlign: 'center', lineHeight: 19 },
});
