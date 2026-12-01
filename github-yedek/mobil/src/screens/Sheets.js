// Kavram çekmecesi, görsel stüdyo ve kavram ekleme pencereleri.
import React, { useEffect, useMemo, useRef, useState } from 'react';
import { View, Text, StyleSheet, Pressable, Image } from 'react-native';
import SvgHtml from '../ui/SvgHtml';
import { captureRef } from 'react-native-view-shot';
import Icon from '../ui/Icon';
import { C, F, R, alpha } from '../ui/theme';
import { Sheet, Btn, Glass, SectionTitle, Field, Select, Visual } from '../ui/kit';
import { THEMES, STYLE_INFO, articleVisualSpec, makeVisual, svgDataUrl, svgFromDataUrl } from '../logic/visual';
import {
  useStore, closeNodeDrawer, relatedArticles, readArticle, saveNoteFromDrawer, openVisualStudioForNode,
  setUi, attachVisual, createCustomNode, shareFile, toast, tTitle, IS_WEB, webSvgToPng,
} from '../logic/store';

/* ---------- Kavram çekmecesi ---------- */
export function NodeDrawer() {
  const S = useStore();
  const id = S.ui.drawer;
  const node = id && S.graphData.nodes.find(n => n.id === id);
  const [note, setNote] = useState('');
  useEffect(() => setNote(''), [id]);
  if (!node) return null;
  const rel = relatedArticles(id);
  const notes = S.savedNotes.filter(n => n.concepts.includes(id));
  const img = node.customImage ? svgFromDataUrl(node.customImage) : null;
  return (
    <Sheet visible={!!node} onClose={closeNodeDrawer} title={node.id} icon={node.group === 'hub' ? 'brain' : 'link'} iconColor={node.color}
      subtitle={`Seviye ${node.count} · ${node.group === 'hub' ? 'Ana alan' : 'Alt kavram'}`}>
      <Glass style={{ padding: 12 }}><Text style={st.desc}>{node.desc || 'Aktif kavram.'}</Text></Glass>

      <SectionTitle icon="palette" title="Kavram görseli" color={C.pink}
        right={<Pressable onPress={() => openVisualStudioForNode(node.id)}><Text style={st.link}>Görsel üret</Text></Pressable>} />
      {img ? (
        <View style={st.imgBox}><SvgHtml xml={img} /></View>
      ) : (
        <View style={[st.imgBox, st.imgEmpty]}>
          <Icon name="palette" size={28} gradient={['#f472b6', '#8b7cf6']} />
          <Text style={st.dim}>Henüz görsel yok.</Text>
          <Btn title="Görsel üret" icon="sparkles" size="sm" variant="soft" color={C.pink} onPress={() => openVisualStudioForNode(node.id)} />
        </View>
      )}

      <SectionTitle icon="book" title="Bu balonu büyüten haberler" color={C.primary} />
      {rel.length ? rel.map(a => (
        <Pressable key={a.id} onPress={() => readArticle(a.id)} style={({ pressed }) => [st.relItem, pressed && { backgroundColor: C.surfaceHi }]}>
          <Icon name="news" size={15} color={C.primary} />
          <Text style={st.relText} numberOfLines={2}>{tTitle(a)}</Text>
          <Icon name="chevronRight" size={15} color={C.faint} />
        </Pressable>
      )) : <Text style={st.dimItalic}>İlişkili haber yok.</Text>}

      <SectionTitle icon="note" title="Notlarım ve bilgi kartlarım" color={C.amber} />
      {notes.length ? notes.map(n => (
        <View key={n.id} style={st.noteItem}><Text style={st.noteText}>{n.text}</Text><Text style={st.noteDate}>{n.date}</Text></View>
      )) : <Text style={st.dimItalic}>Not yok.</Text>}
      <Glass style={{ padding: 12, gap: 10 }}>
        <Field value={note} onChangeText={setNote} multiline placeholder="Bu kavramla ilgili notunu yaz..." />
        <Btn title="Notu kaydet" icon="check" onPress={() => { if (saveNoteFromDrawer(note)) setNote(''); }} />
      </Glass>
    </Sheet>
  );
}

/* ---------- Görsel stüdyo ---------- */
export function StudioSheet() {
  const S = useStore();
  const open = S.ui.studio;
  const shotRef = useRef(null);
  const [artId, setArtId] = useState(null);
  const [seed, setSeed] = useState(1);
  const [theme, setTheme] = useState('beyin');
  const [style, setStyle] = useState('bio');
  const [label, setLabel] = useState('');
  const [nodeId, setNodeId] = useState('');
  const [ai, setAi] = useState({ uri: null, note: '“AI görsel dene” habere göre yapay zeka görseli ister. Servis erişilemezse çizilen görsel kullanılır.', ok: false });

  const art = artId && S.articles.find(a => a.id === artId);
  const applyArticle = (id, wantNode) => {
    const a = S.articles.find(x => x.id === id); if (!a) return;
    const spec = articleVisualSpec(a, S.articleVisuals);
    setArtId(id); setSeed(spec.seed); setTheme(spec.theme); setStyle(spec.style); setLabel(spec.label);
    const target = wantNode || [...a.kids, ...a.hubs].find(c => S.graphData.nodes.some(n => n.id === c));
    setNodeId(target || '');
    setAi(x => ({ ...x, uri: null, ok: false }));
  };
  useEffect(() => { if (open) applyArticle(open.articleId, open.nodeId); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const spec = art ? { ...articleVisualSpec(art, S.articleVisuals), seed, theme, style, label } : null;
  const svg = useMemo(() => spec ? makeVisual(spec) : '', [spec && JSON.stringify(spec)]); // eslint-disable-line react-hooks/exhaustive-deps

  const articleOpts = useMemo(() => {
    const opts = S.articles.slice(0, 300);
    const extra = artId && !opts.some(a => a.id === artId) && S.articles.find(a => a.id === artId);
    if (extra) opts.unshift(extra);
    return opts.map(a => ({ value: a.id, label: tTitle(a), icon: 'news' }));
  }, [S.articles, artId]);
  if (!open || !art) return null;

  const close = () => setUi({ studio: null });
  const tryAI = () => {
    const prompt = `${art.en}, scientific neuroscience illustration, ${style === 'book' ? 'clean textbook style, white background' : 'glowing bioluminescent neurons, dark background'}`;
    setAi({ uri: `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=768&height=480&nologo=true&seed=${seed}`, ok: false, note: 'AI görseli isteniyor...' });
  };
  const download = async () => {
    if (IS_WEB) { webSvgToPng(svg, 'norozihin-gorsel.png'); return; }
    try {
      const uri = await captureRef(shotRef, { format: 'png', width: 1280, height: 800, result: 'tmpfile', fileName: 'norozihin-gorsel' });
      await shareFile(uri, 'image/png');
    } catch (e) { toast('Görsel dışa aktarılamadı.'); }
  };

  return (
    <Sheet visible onClose={close} full title="Nöro-görsel stüdyosu" subtitle="Habere göre çizilen illüstrasyonu düzenle, balona kaydet veya paylaş" icon="palette" iconColor={C.pink}>
      <View ref={shotRef} collapsable={false} style={st.preview}>
        <Visual xml={svg} />
      </View>
      {ai.uri && (
        <Image source={{ uri: ai.uri }} style={[st.aiImg, !ai.ok && { height: 0 }]} resizeMode="cover"
          onLoad={() => setAi(x => ({ ...x, ok: true, note: 'AI görseli hazır. Balona ise çizilen görsel kaydedilir.' }))}
          onError={() => setAi(x => ({ ...x, uri: null, ok: false, note: 'AI görsel servisine ulaşılamadı. Habere göre çizilen görsel kullanılabilir.' }))} />
      )}
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn title="Yeni varyasyon" icon="shuffle" variant="studio" flex onPress={() => setSeed(x => x + 1)} />
        <Btn title="AI görsel dene" icon="sparkles" variant="soft" color={C.fuchsia} flex onPress={tryAI} />
      </View>
      <Text style={st.dim}>{ai.note}</Text>

      <Select label="1. Hangi habere göre?" value={artId} options={articleOpts} onChange={id => applyArticle(id)} />
      <Text style={st.label}>2. Sahne</Text>
      <View style={st.themeGrid}>
        {Object.entries(THEMES).map(([k, v]) => {
          const on = k === theme;
          return (
            <Pressable key={k} onPress={() => setTheme(k)} style={[st.themeItem, on && { borderColor: alpha(C.pink, 0.8), backgroundColor: alpha(C.pink, 0.14) }]}>
              <Icon name={v.icon} size={20} color={on ? C.pink : C.textDim} />
              <Text style={[st.themeText, on && { color: '#fff' }]} numberOfLines={2}>{v.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={st.label}>3. Stil</Text>
      <View style={st.themeGrid}>
        {Object.entries(STYLE_INFO).map(([k, v]) => {
          const on = k === style;
          return (
            <Pressable key={k} onPress={() => setStyle(k)} style={[st.styleItem, on && { borderColor: alpha(C.primary, 0.8), backgroundColor: alpha(C.primary, 0.18) }]}>
              <Icon name={v.icon} size={18} color={on ? '#fff' : C.textDim} />
              <Text style={[st.themeText, { fontSize: 12.5 }, on && { color: '#fff' }]}>{v.label}</Text>
            </Pressable>
          );
        })}
      </View>
      <Field label="4. Görsel yazısı" value={label} onChangeText={setLabel} />
      <Select label="5. Hangi balona kaydedilsin?" value={nodeId} onChange={setNodeId}
        options={[{ value: '', label: 'Balona kaydetme', icon: 'close' }, ...S.graphData.nodes.map(n => ({ value: n.id, label: n.id, icon: 'dot', color: n.color }))]} />
      <View style={{ flexDirection: 'row', gap: 8 }}>
        <Btn title="Balona ve habere kaydet" icon="pin" variant="mint" flex onPress={() => attachVisual({ artId, spec, nodeId, dataUrl: svgDataUrl(svg) })} />
        <Btn title="PNG" icon="download" variant="ghost" onPress={download} />
      </View>
    </Sheet>
  );
}

/* ---------- Kavram ekle ---------- */
const TYPES = [
  { value: 'hub|#8b7cf6', label: 'Ana alan', color: '#8b7cf6' },
  { value: 'child|#34d399', label: 'Beyin bölgesi', color: '#34d399' },
  { value: 'child|#fbbf24', label: 'Mekanizma / süreç', color: '#fbbf24' },
];
export function AddNodeSheet() {
  const S = useStore();
  const [name, setName] = useState('');
  const [type, setType] = useState(TYPES[0].value);
  const [parent, setParent] = useState('');
  const [desc, setDesc] = useState('');
  const close = () => setUi({ addNode: false });
  const submit = () => {
    if (!createCustomNode({ name, type, parent, desc })) return;
    setName(''); setDesc(''); close();
  };
  return (
    <Sheet visible={S.ui.addNode} onClose={close} title="Kendi kavram balonunu ekle" icon="plus" iconColor={C.mint}>
      <Field label="Kavram adı" value={name} onChangeText={setName} placeholder="Örn: GABA, Default Mode Ağı..." />
      <Text style={st.label}>Kavram türü</Text>
      <View style={{ gap: 8 }}>
        {TYPES.map(t => {
          const on = t.value === type;
          return (
            <Pressable key={t.value} onPress={() => setType(t.value)} style={[st.typeItem, on && { borderColor: alpha(t.color, 0.8), backgroundColor: alpha(t.color, 0.12) }]}>
              <View style={[st.typeDot, { backgroundColor: t.color, shadowColor: t.color }]} />
              <Text style={[st.typeText, on && { color: '#fff' }]}>{t.label}</Text>
              {on && <Icon name="check" size={16} color={t.color} />}
            </Pressable>
          );
        })}
      </View>
      <Select label="Bağlanacağı balon" value={parent} onChange={setParent}
        options={[{ value: '', label: 'Bağımsız', icon: 'dot', color: C.faint }, ...S.graphData.nodes.map(n => ({ value: n.id, label: n.id, icon: 'dot', color: n.color }))]} />
      <Field label="Açıklama" value={desc} onChangeText={setDesc} multiline />
      <Btn title="Haritaya ekle" icon="plus" variant="mint" size="lg" onPress={submit} disabled={!name.trim()} />
    </Sheet>
  );
}

const st = StyleSheet.create({
  desc: { color: C.textDim, fontFamily: F.regular, fontSize: 13.5, lineHeight: 20 },
  link: { color: C.pink, fontFamily: F.semi, fontSize: 12, textDecorationLine: 'underline' },
  imgBox: { aspectRatio: 640 / 400, width: '100%', borderRadius: R.md, overflow: 'hidden', borderWidth: 1, borderColor: C.border, backgroundColor: 'rgba(0,0,0,0.25)' },
  imgEmpty: { alignItems: 'center', justifyContent: 'center', gap: 8 },
  dim: { color: C.muted, fontFamily: F.regular, fontSize: 12, lineHeight: 17 },
  dimItalic: { color: C.faint, fontFamily: F.regular, fontStyle: 'italic', fontSize: 12 },
  relItem: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  relText: { flex: 1, color: '#c4b5fd', fontFamily: F.semi, fontSize: 12.5 },
  noteItem: { padding: 10, borderRadius: R.md, backgroundColor: alpha(C.amber, 0.08), borderWidth: 1, borderColor: alpha(C.amber, 0.25), gap: 4 },
  noteText: { color: C.text, fontFamily: F.regular, fontSize: 12.5, lineHeight: 18 },
  noteDate: { color: C.amber, fontFamily: F.medium, fontSize: 10.5 },
  preview: { borderRadius: R.lg, overflow: 'hidden', borderWidth: 1, borderColor: C.borderHi },
  aiImg: { width: '100%', aspectRatio: 768 / 480, borderRadius: R.lg },
  label: { color: C.textDim, fontFamily: F.semi, fontSize: 12 },
  themeGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  themeItem: { flexBasis: '31%', flexGrow: 1, alignItems: 'center', gap: 6, paddingVertical: 12, paddingHorizontal: 6, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  themeText: { color: C.muted, fontFamily: F.medium, fontSize: 11, textAlign: 'center' },
  styleItem: { flexBasis: '47%', flexGrow: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 12, borderRadius: R.md, backgroundColor: C.surface, borderWidth: 1, borderColor: C.border },
  typeItem: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, borderRadius: R.md, borderWidth: 1, borderColor: C.border, backgroundColor: C.surface },
  typeDot: { width: 14, height: 14, borderRadius: 7, shadowOpacity: 0.9, shadowRadius: 6, shadowOffset: { width: 0, height: 0 } },
  typeText: { flex: 1, color: C.textDim, fontFamily: F.medium, fontSize: 13.5 },
});
