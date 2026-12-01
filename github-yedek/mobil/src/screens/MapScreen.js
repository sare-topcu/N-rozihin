// Zihin haritası: d3-force ile fizik simülasyonu, react-native-svg ile çizim.
// Tek parmakla kaydır, iki parmakla yakınlaştır, balonu sürükle, dokununca kavram çekmecesi açılır.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { View, Text, StyleSheet, PanResponder, Pressable } from 'react-native';
import Svg, { Defs, RadialGradient, Stop, G, Line, Circle, Text as SvgText, Pattern, Rect } from 'react-native-svg';
import { forceSimulation, forceLink, forceManyBody, forceCenter, forceCollide } from 'd3-force';
import { captureRef } from 'react-native-view-shot';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Icon from '../ui/Icon';
import { C, F, R, alpha } from '../ui/theme';
import { Btn, Glass } from '../ui/kit';
import { useStore, S as STORE, getNodeRadius, openNodeDrawer, setUi, shareFile, toast, IS_WEB, webSvgToPng } from '../logic/store';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const dist = (a, b) => Math.hypot(a.pageX - b.pageX, a.pageY - b.pageY);
const mid = (a, b) => ({ x: (a.pageX + b.pageX) / 2, y: (a.pageY + b.pageY) / 2 });

export default function MapScreen({ compact }) {
  const S = useStore();
  const insets = useSafeAreaInsets();
  const topInset = compact ? 0 : insets.top;
  const [, setTick] = useState(0);
  const [tf, setTf] = useState({ x: 0, y: 0, k: 1 });
  const tfRef = useRef(tf); tfRef.current = tf;
  const size = useRef({ w: 0, h: 0 });
  const origin = useRef({ x: 0, y: 0 });
  const boxRef = useRef(null);
  const shotRef = useRef(null);
  const raf = useRef(null);
  const anim = useRef(null);

  // Simülasyon (web: d3.forceSimulation ile aynı kuvvetler)
  const simRef = useRef(null);
  if (!simRef.current) {
    simRef.current = forceSimulation()
      .force('link', forceLink().id(d => d.id).distance(d => d.isHubLink ? 155 : 110))
      .force('charge', forceManyBody().strength(d => d.group === 'hub' ? -580 : -300))
      .force('center', forceCenter(200, 300))
      .force('collide', forceCollide().radius(d => getNodeRadius(d) + 20).iterations(2))
      .stop();
  }
  const sim = simRef.current;

  const fitMap = useCallback((animate = true) => {
    const { w: W, h: H } = size.current, nodes = STORE.graphData.nodes;
    if (!nodes.length || !W || !H) return;
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    nodes.forEach(n => {
      if (!isFinite(n.x) || !isFinite(n.y)) return;
      const r = getNodeRadius(n) + 34;
      x0 = Math.min(x0, n.x - r); x1 = Math.max(x1, n.x + r); y0 = Math.min(y0, n.y - r); y1 = Math.max(y1, n.y + r + 16);
    });
    if (!isFinite(x0)) return;
    const top = compact ? 120 : 150 + topInset, pad = 24, bottom = compact ? 24 : 110;
    const k = Math.max(.25, Math.min(1.4, (W - 2 * pad) / (x1 - x0), (H - top - bottom) / (y1 - y0)));
    const to = { x: W / 2 - k * (x0 + x1) / 2, y: top + (H - top - bottom) / 2 - k * (y0 + y1) / 2, k };
    cancelAnimationFrame(anim.current);
    if (!animate) { setTf(to); return; }
    const from = tfRef.current, t0 = Date.now(), D = 650;
    const step = () => {
      const p = Math.min(1, (Date.now() - t0) / D), e = 1 - Math.pow(1 - p, 3);
      setTf({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, k: from.k + (to.k - from.k) * e });
      if (p < 1) anim.current = requestAnimationFrame(step);
    };
    anim.current = requestAnimationFrame(step);
  }, [compact, topInset]);

  // Her tick'te en fazla bir kare çiz
  useEffect(() => {
    sim.on('tick', () => {
      if (raf.current) return;
      raf.current = requestAnimationFrame(() => { raf.current = null; setTick(t => t + 1); });
    });
    sim.on('end', () => { if (STORE.fitPending) { STORE.fitPending = false; fitMap(); } });
    return () => { sim.stop(); sim.on('tick', null).on('end', null); cancelAnimationFrame(raf.current); cancelAnimationFrame(anim.current); };
  }, [sim, fitMap]);

  // Grafik değişince (web: renderGraph)
  useEffect(() => {
    sim.nodes(STORE.graphData.nodes);
    sim.force('link').links(STORE.graphData.links);
    sim.alpha(.8).restart();
    const t = setTimeout(() => { if (STORE.fitPending) { STORE.fitPending = false; fitMap(); } }, 1600);
    return () => clearTimeout(t);
  }, [S.graphVersion, sim, fitMap]);

  // Web: fare tekerleğiyle imlecin olduğu noktaya göre yakınlaştır (web sürümündeki d3.zoom gibi)
  useEffect(() => {
    if (!IS_WEB || !boxRef.current || !boxRef.current.addEventListener) return;
    const el = boxRef.current;
    const onWheel = ev => {
      ev.preventDefault();
      const r = el.getBoundingClientRect(), px = ev.clientX - r.left, py = ev.clientY - r.top;
      const t = tfRef.current, k = clamp(t.k * Math.pow(2, -ev.deltaY * (ev.deltaMode ? 0.05 : 0.002)), .25, 3.5);
      const wx = (px - t.x) / t.k, wy = (py - t.y) / t.k;
      setTf({ k, x: px - wx * k, y: py - wy * k });
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onLayout = e => {
    const { width, height } = e.nativeEvent.layout;
    size.current = { w: width, h: height };
    STORE.mapSize = { w: width, h: height };
    sim.force('center', forceCenter(width / 2, height / 2)); sim.alpha(.3).restart();
    boxRef.current && boxRef.current.measureInWindow((x, y) => { origin.current = { x, y }; });
    setTimeout(() => fitMap(false), 60);
  };

  // Dokunma: balon sürükleme / dokunma, harita kaydırma ve iki parmakla yakınlaştırma
  const g = useRef({});
  const toWorld = (px, py) => { const t = tfRef.current; return { x: (px - origin.current.x - t.x) / t.k, y: (py - origin.current.y - t.y) / t.k }; };
  const hit = (px, py) => {
    const p = toWorld(px, py);
    let best = null;
    for (const n of STORE.graphData.nodes) { const r = getNodeRadius(n) + 6; const d = Math.hypot(n.x - p.x, n.y - p.y); if (d < r && (!best || d < best.d)) best = { n, d }; }
    return best && best.n;
  };
  const responder = useRef(PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: e => {
      boxRef.current && boxRef.current.measureInWindow((x, y) => { origin.current = { x, y }; });
      const ts = e.nativeEvent.touches || [];
      const t0 = ts[0] || e.nativeEvent;
      const node = hit(t0.pageX, t0.pageY);
      g.current = { node, start: { x: t0.pageX, y: t0.pageY }, moved: 0, tf: { ...tfRef.current }, at: Date.now(), pinch: null };
      if (node) { simRef.current.alphaTarget(.3).restart(); node.fx = node.x; node.fy = node.y; }
    },
    onPanResponderMove: e => {
      const st = g.current, ts = e.nativeEvent.touches && e.nativeEvent.touches.length ? e.nativeEvent.touches : [e.nativeEvent];
      if (ts.length >= 2) {
        if (st.node) { st.node.fx = null; st.node.fy = null; simRef.current.alphaTarget(0); st.node = null; }
        const d = dist(ts[0], ts[1]), m = mid(ts[0], ts[1]);
        if (!st.pinch) { st.pinch = { d, m, tf: { ...tfRef.current } }; return; }
        const p = st.pinch, k = clamp(p.tf.k * d / p.d, .25, 3.5);
        const ox = origin.current.x, oy = origin.current.y;
        const wx = (p.m.x - ox - p.tf.x) / p.tf.k, wy = (p.m.y - oy - p.tf.y) / p.tf.k;
        setTf({ k, x: m.x - ox - wx * k, y: m.y - oy - wy * k });
        st.moved = 99;
        return;
      }
      const t0 = ts[0]; if (!t0) return;
      if (st.pinch) { st.pinch = null; st.start = { x: t0.pageX, y: t0.pageY }; st.tf = { ...tfRef.current }; }
      const dx = t0.pageX - st.start.x, dy = t0.pageY - st.start.y;
      st.moved = Math.max(st.moved, Math.hypot(dx, dy));
      if (st.node) { const p = toWorld(t0.pageX, t0.pageY); st.node.fx = p.x; st.node.fy = p.y; }
      else setTf({ k: st.tf.k, x: st.tf.x + dx, y: st.tf.y + dy });
    },
    onPanResponderRelease: () => {
      const st = g.current;
      if (st.node) {
        simRef.current.alphaTarget(0); st.node.fx = null; st.node.fy = null;
        if (st.moved < 8) openNodeDrawer(st.node.id);
      }
      g.current = {};
    },
    onPanResponderTerminate: () => { const st = g.current; if (st.node) { simRef.current.alphaTarget(0); st.node.fx = null; st.node.fy = null; } g.current = {}; },
  })).current;

  const exportPNG = async () => {
    if (IS_WEB) {
      const el = shotRef.current && shotRef.current.querySelector && shotRef.current.querySelector('svg');
      if (!el) { toast('Harita görüntüsü alınamadı.'); return; }
      const { w, h } = size.current, clone = el.cloneNode(true);
      clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); clone.setAttribute('width', w); clone.setAttribute('height', h);
      webSvgToPng(new XMLSerializer().serializeToString(clone), 'norozihin-harita.png', Math.round(w), Math.round(h), '#0b0824');
      return;
    }
    try {
      const uri = await captureRef(shotRef, { format: 'png', quality: 1, result: 'tmpfile', fileName: 'norozihin-harita' });
      await shareFile(uri, 'image/png');
    } catch (e) { toast('Harita görüntüsü alınamadı.'); }
  };

  const nodes = S.graphData.nodes, links = S.graphData.links;
  const colors = [...new Set(nodes.map(n => n.color))];
  const gid = c => 'n' + String(c).replace(/[^a-z0-9]/gi, '');

  return (
    <View style={{ flex: 1 }}>
      <View ref={boxRef} onLayout={onLayout} style={StyleSheet.absoluteFill} {...responder.panHandlers}>
        <View ref={shotRef} collapsable={false} style={[StyleSheet.absoluteFill, { backgroundColor: '#0b0824' }]}>
          <Svg width="100%" height="100%">
            <Defs>
              <Pattern id="dots" width={22 * tf.k} height={22 * tf.k} patternUnits="userSpaceOnUse" x={tf.x} y={tf.y}>
                <Circle cx={1.2} cy={1.2} r={1.1} fill="#8b7cf6" fillOpacity={0.28} />
              </Pattern>
              {colors.map(c => (
                <RadialGradient key={c} id={gid(c)} cx="38%" cy="32%" r="75%">
                  <Stop offset="0" stopColor="#ffffff" stopOpacity="0.85" />
                  <Stop offset="0.28" stopColor={c} stopOpacity="1" />
                  <Stop offset="1" stopColor={c} stopOpacity="0.75" />
                </RadialGradient>
              ))}
            </Defs>
            <Rect width="100%" height="100%" fill="url(#dots)" />
            <G transform={`translate(${tf.x},${tf.y}) scale(${tf.k})`}>
              {links.map(l => {
                const s = l.source, t = l.target;
                if (!s || !t || !isFinite(s.x) || !isFinite(t.x)) return null;
                const col = l.isHubLink ? '#8b7cf6' : '#34d399';
                const w = Math.min(1.8 + (l.weight || 1) * 1.2, 8);
                return (
                  <G key={`${s.id || s}-${t.id || t}`}>
                    <Line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke={col} strokeOpacity={0.18} strokeWidth={w + 6} strokeLinecap="round" />
                    <Line x1={s.x} y1={s.y} x2={t.x} y2={t.y} stroke={col} strokeOpacity={0.7} strokeWidth={w} strokeLinecap="round" />
                  </G>
                );
              })}
              {nodes.map(n => {
                if (!isFinite(n.x) || !isFinite(n.y)) return null;
                const r = getNodeRadius(n);
                return (
                  <G key={n.id} transform={`translate(${n.x},${n.y})`}>
                    <Circle r={r + 12} fill={n.color} fillOpacity={0.08} />
                    <Circle r={r + 5} fill="none" stroke={n.color} strokeOpacity={0.35} strokeWidth={6} />
                    <Circle r={r} fill={`url(#${gid(n.color)})`} stroke={n.customImage ? '#f472b6' : 'rgba(255,255,255,0.9)'} strokeWidth={n.customImage ? 3.5 : 1.5} />
                    <SvgText textAnchor="middle" y={4} fill="#1b1440" fontSize={11} fontFamily={F.bold}>{`Sv.${n.count}`}</SvgText>
                    <SvgText textAnchor="middle" y={r + 18} fontSize={n.group === 'hub' ? 13 : 11} fontFamily={F.semi} stroke="#0b0824" strokeWidth={4} strokeLinejoin="round" fill="#0b0824">{n.id}</SvgText>
                    <SvgText textAnchor="middle" y={r + 18} fontSize={n.group === 'hub' ? 13 : 11} fontFamily={F.semi} fill="#ece8ff">{n.id}</SvgText>
                  </G>
                );
              })}
            </G>
          </Svg>
        </View>
      </View>

      {/* Lejant */}
      <View style={[st.legendWrap, { top: compact ? 12 : topInset + 12 }]} pointerEvents="none">
        <Glass strong style={st.legend}>
          <View style={st.legendHead}>
            <Icon name="network" size={14} color={C.primary} />
            <Text style={st.legendTitle}>Nöral zihin haritan</Text>
            <Text style={st.legendHint}>Balonlara dokun</Text>
          </View>
          {!compact && <Text style={st.legendText}>Her okuduğun haber ilgili kavram balonlarını büyütür. Balona dokununca notların, görselin ve o kavramı büyüten haberler açılır.</Text>}
          <View style={st.legendRow}>
            {[['Ana alan', '#8b7cf6'], ['Beyin bölgesi', '#34d399'], ['Mekanizma', '#fbbf24']].map(([t, c]) => (
              <View key={t} style={st.legendItem}><View style={[st.dot, { backgroundColor: c, shadowColor: c }]} /><Text style={st.legendItemText}>{t}</Text></View>
            ))}
          </View>
        </Glass>
      </View>

      {/* Sağ üst düğmeler */}
      <View style={[st.tools, { top: compact ? 12 : topInset + 12 }]}>
        <Pressable onPress={() => fitMap()} style={st.tool} accessibilityLabel="Tüm balonları ekrana sığdır"><Icon name="crosshair" size={18} color={C.text} /></Pressable>
        <Pressable onPress={exportPNG} style={st.tool} accessibilityLabel="Haritayı PNG olarak paylaş"><Icon name="camera" size={18} color={C.text} /></Pressable>
      </View>

      {/* Boş harita */}
      {!nodes.length && (
        <View style={st.empty} pointerEvents="none">
          <View style={st.emptyOrb}><Icon name="brain" size={34} gradient={['#a78bfa', '#f472b6']} /></View>
          <Text style={st.emptyTitle}>Zihin haritan henüz boş</Text>
          <Text style={st.emptyText}>Haberler sekmesinden bir haber aç; ilk balonlar burada belirecek.</Text>
        </View>
      )}

      {/* Kavram ekle */}
      <View style={[st.fab, compact && { bottom: 16 }]}>
        <Btn title="Kavram ekle" icon="plus" variant="mint" onPress={() => setUi({ addNode: true })} />
      </View>
    </View>
  );
}

const st = StyleSheet.create({
  legendWrap: { position: 'absolute', top: 70, left: 14, right: 110 },
  legend: { padding: 12, gap: 6, borderRadius: R.md, backgroundColor: 'rgba(18,13,46,0.82)' },
  legendHead: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  legendTitle: { color: C.primary, fontFamily: F.bold, fontSize: 12 },
  legendHint: { marginLeft: 'auto', color: C.faint, fontFamily: F.regular, fontSize: 10 },
  legendText: { color: C.muted, fontFamily: F.regular, fontSize: 11, lineHeight: 16 },
  legendRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, paddingTop: 6, borderTopWidth: 1, borderTopColor: C.border },
  legendItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  legendItemText: { color: C.textDim, fontFamily: F.medium, fontSize: 10.5 },
  dot: { width: 9, height: 9, borderRadius: 5, shadowOpacity: 0.9, shadowRadius: 4, shadowOffset: { width: 0, height: 0 } },
  tools: { position: 'absolute', top: 70, right: 14, gap: 8 },
  tool: { width: 42, height: 42, borderRadius: 14, alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(18,13,46,0.85)', borderWidth: 1, borderColor: C.borderHi },
  empty: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center', padding: 32, gap: 8 },
  emptyOrb: { width: 76, height: 76, borderRadius: 38, alignItems: 'center', justifyContent: 'center', backgroundColor: alpha(C.primary, 0.12), borderWidth: 1, borderColor: alpha(C.primary, 0.3), marginBottom: 6 },
  emptyTitle: { color: C.text, fontFamily: F.brand, fontSize: 17 },
  emptyText: { color: C.muted, fontFamily: F.regular, fontSize: 12.5, textAlign: 'center' },
  fab: { position: 'absolute', right: 16, bottom: 104 },
});
