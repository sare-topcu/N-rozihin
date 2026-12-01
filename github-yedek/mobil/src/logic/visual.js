// Görsel üretici: habere göre SVG sahnesi çizer (web/index.html'deki drawVisual'ın birebir kopyası).
// Üretilen SVG metni react-native-svg'nin SvgXml bileşeniyle gösterilir.
import { NEURO_ONTOLOGY } from '../data/ontology';

export function esc(s) { return String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])); }

// Sahne adları: emoji yerine SVG ikon adı
export const THEMES = {
  uyku:    { label: 'Uyku ve ritim',            icon: 'moon' },
  genetik: { label: 'DNA sarmalı',              icon: 'dna' },
  beyin:   { label: 'Beyin ve vurgulu bölge',   icon: 'brain' },
  ag:      { label: 'Nöron ağı',                icon: 'network' },
  spike:   { label: 'Ateşleme deseni',          icon: 'spike' },
  yz:      { label: 'Yapay zeka çipi',          icon: 'cpu' },
  dalga:   { label: 'Beyin ve ses dalgaları',   icon: 'wave' },
  zihin:   { label: 'Zihin ve dil',             icon: 'message' },
  goz:     { label: 'Göz ve illüzyon',          icon: 'eye' },
};
export const STYLE_INFO = {
  pastel: { label: 'Pastel',          icon: 'flower' },
  bio:    { label: 'Biyolüminesans',  icon: 'sparkles' },
  book:   { label: 'Ders kitabı',     icon: 'book' },
  neon:   { label: 'Neon devre',      icon: 'cpu' },
};
// Yeni koyu arayüze uyması için haber görsellerinin varsayılan stili (web sürümünde 'pastel').
export const DEFAULT_STYLE = 'bio';
export const STYLES = {
  pastel: { bg:'#fffdfd', line:'#a49cc9', text:'#2d2645', sub:'#7a6fb0', glow:true, light:true },
  bio:  { bg:'#050816', line:'#c7d2fe', text:'#f8fafc', sub:'#a5b4fc', glow:true },
  book: { bg:'#f8fafc', line:'#334155', text:'#0f172a', sub:'#475569', glow:false, light:true },
  neon: { bg:'#020005', line:'#22d3ee', text:'#f0abfc', sub:'#67e8f9', glow:true, accent:'#f0abfc' }
};
export function hashStr(s) { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const f1 = n => Math.round(n * 10) / 10;
const visCache = new Map();

export function makeVisual(spec) {
  const key = JSON.stringify(spec);
  if (visCache.has(key)) return visCache.get(key);
  const out = drawVisual(spec);
  if (visCache.size > 400) visCache.clear();
  visCache.set(key, out); return out;
}
function drawVisual({ theme='beyin', color='#8b7cf6', label='', sub='', seed=1, style='pastel' }) {
  const W = 640, H = 400, R = rng(seed), st = STYLES[style] || STYLES.pastel;
  const Y = st.light ? '#f59e0b' : '#fde68a';
  const A = st.accent || color, L = st.line, u = 'v' + (seed % 1e6) + Math.floor(R() * 1e6);
  const glow = st.glow ? `filter="url(#g${u})"` : '';
  let o = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
    <defs>
      <radialGradient id="r${u}" cx="${f1(30 + R() * 40)}%" cy="${f1(30 + R() * 30)}%" r="75%"><stop offset="0" stop-color="${color}" stop-opacity="${style === 'book' ? .18 : st.light ? .32 : .45}"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
      <linearGradient id="b${u}" x1="0" y1="0" x2="0" y2="1"><stop offset=".55" stop-color="${st.bg}" stop-opacity="0"/><stop offset="1" stop-color="${st.bg}" stop-opacity=".92"/></linearGradient>
      <filter id="g${u}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    </defs>
    <rect width="${W}" height="${H}" fill="${st.bg}"/><rect width="${W}" height="${H}" fill="url(#r${u})"/>`;
  for (let i = 0; i < 40; i++) o += `<circle cx="${f1(R() * W)}" cy="${f1(R() * H)}" r="${f1(.6 + R() * 1.8)}" fill="${A}" opacity="${f1(.15 + R() * .5)}"/>`;

  if (theme === 'uyku') {
    const mx = 430 + R() * 120, my = 80 + R() * 40;
    o += `<circle cx="${f1(mx)}" cy="${f1(my)}" r="48" fill="${Y}" ${glow}/><circle cx="${f1(mx + 22)}" cy="${f1(my - 14)}" r="44" fill="${st.bg}"/>`;
    ['z','z','Z'].forEach((z, i) => o += `<text x="${f1(mx - 110 + i * 26)}" y="${f1(my + 30 - i * 26)}" font-family="sans-serif" font-weight="700" font-size="${16 + i * 8}" fill="${A}" opacity=".85">${z}</text>`);
    for (let k = 0; k < 5; k++) {
      const y0 = 190 + k * 30, amp = 26 - k * 4, fr = .018 + k * .012 + R() * .006, ph = R() * 6;
      let d = ''; for (let x = 0; x <= W; x += 6) d += (x ? 'L' : 'M') + x + ',' + f1(y0 + amp * Math.sin(x * fr + ph) + (R() - .5) * 3);
      o += `<path d="${d}" fill="none" stroke="${k === 0 ? A : L}" stroke-width="${k === 0 ? 3 : 1.6}" opacity="${f1(1 - k * .16)}" ${k === 0 ? glow : ''}/>`;
    }
  } else if (theme === 'genetik') {
    const ph = R() * 6, m = 6 + Math.floor(R() * 18); let top = '', bot = '';
    for (let i = 0; i <= 30; i++) {
      const x = 40 + i * 19, s = Math.sin(i * .42 + ph), y1 = 180 + 75 * s, y2 = 180 - 75 * s, hot = i === m;
      top += (i ? 'L' : 'M') + x + ',' + f1(y1); bot += (i ? 'L' : 'M') + x + ',' + f1(y2);
      o += `<line x1="${x}" y1="${f1(y1)}" x2="${x}" y2="${f1(y2)}" stroke="${hot ? '#fb7185' : (i % 2 ? A : L)}" stroke-width="${hot ? 5 : 2.5}" opacity="${hot ? 1 : .7}" ${hot ? glow : ''}/>`;
      if (hot) o += `<circle cx="${x}" cy="180" r="26" fill="none" stroke="#fb7185" stroke-width="2" stroke-dasharray="4 4"/>`;
    }
    o += `<path d="${top}" fill="none" stroke="${A}" stroke-width="4" ${glow}/><path d="${bot}" fill="none" stroke="${L}" stroke-width="4" opacity=".85"/>`;
  } else if (theme === 'beyin' || theme === 'zihin') {
    const cx = theme === 'zihin' ? 250 : 320, cy = 170, ph = R() * 6;
    if (theme === 'zihin') {
      o += `<path d="M190,345 C192,312 168,296 166,258 C134,246 132,170 176,116 C222,62 334,52 378,108 C404,140 404,172 398,194 L420,232 L400,240 C404,258 400,274 388,280 C394,298 376,312 344,306 L336,345 Z" fill="${A}" fill-opacity=".12" stroke="${L}" stroke-width="2.5"/>`;
      const pts = []; for (let i = 0; i < 12; i++) pts.push([200 + R() * 160, 92 + R() * 110]);
      pts.forEach((p, i) => pts.forEach((q, j) => { if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 75) o += `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(q[0])}" y2="${f1(q[1])}" stroke="${A}" stroke-width="1.4" opacity=".55"/>`; }));
      pts.forEach(p => o += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(3 + R() * 4)}" fill="${A}" ${glow}/>`);
      for (let b = 0; b < 3; b++) {
        const bx = 440 + R() * 30 - b * 6, by = 70 + b * 78, bw = 130 + R() * 40;
        o += `<rect x="${f1(bx)}" y="${by}" width="${f1(bw)}" height="54" rx="14" fill="${st.bg}" stroke="${b === 1 ? A : L}" stroke-width="2"/>`;
        for (let l = 0; l < 2; l++) o += `<line x1="${f1(bx + 16)}" y1="${by + 20 + l * 15}" x2="${f1(bx + 16 + (bw - 40) * (.5 + R() * .5))}" y2="${by + 20 + l * 15}" stroke="${b === 1 ? A : L}" stroke-width="5" stroke-linecap="round" opacity=".7"/>`;
      }
    } else {
      let d = ''; for (let a = 0; a <= 64; a++) { const t = a / 64 * Math.PI * 2, r = 1 + .05 * Math.sin(7 * t + ph); const x = cx + 175 * Math.cos(t) * r, y = cy + 112 * Math.sin(t) * r * (Math.sin(t) > 0 ? .82 : 1); d += (a ? 'L' : 'M') + f1(x) + ',' + f1(y); }
      o += `<path d="${d}Z" fill="${A}" fill-opacity=".1" stroke="${L}" stroke-width="2.5"/>`;
      o += `<ellipse cx="${cx + 110}" cy="${cy + 108}" rx="52" ry="30" fill="${A}" fill-opacity=".08" stroke="${L}" stroke-width="2"/><path d="M${cx + 40},${cy + 92} q8,50 -6,96" fill="none" stroke="${L}" stroke-width="10" stroke-linecap="round" opacity=".7"/>`;
      for (let g = 0; g < 11; g++) { const x = cx - 140 + R() * 270, y = cy - 80 + R() * 150; o += `<path d="M${f1(x)},${f1(y)} q${f1(20 + R() * 25)},${f1(-30 + R() * 60)} ${f1(45 + R() * 30)},${f1(-10 + R() * 20)}" fill="none" stroke="${L}" stroke-width="1.6" opacity=".45"/>`; }
      const hx = cx - 110 + R() * 210, hy = cy - 60 + R() * 110;
      [52, 36].forEach((r, i) => o += `<circle cx="${f1(hx)}" cy="${f1(hy)}" r="${r}" fill="none" stroke="${A}" stroke-width="${i ? 2 : 1}" opacity="${i ? .8 : .4}"/>`);
      o += `<circle cx="${f1(hx)}" cy="${f1(hy)}" r="22" fill="${A}" opacity=".85" ${glow}/>`;
    }
  } else if (theme === 'ag') {
    const pts = []; for (let i = 0; i < 16; i++) pts.push([70 + R() * 500, 50 + R() * 250]);
    pts.forEach(p => { for (let k = 0; k < 4; k++) { const a = R() * 6.28, len = 14 + R() * 22; o += `<line x1="${f1(p[0])}" y1="${f1(p[1])}" x2="${f1(p[0] + Math.cos(a) * len)}" y2="${f1(p[1] + Math.sin(a) * len)}" stroke="${L}" stroke-width="1.2" opacity=".5"/>`; } });
    pts.forEach((p, i) => pts.forEach((q, j) => { if (j > i && Math.hypot(p[0] - q[0], p[1] - q[1]) < 160) { o += `<path d="M${f1(p[0])},${f1(p[1])} Q${f1((p[0] + q[0]) / 2 + (R() - .5) * 60)},${f1((p[1] + q[1]) / 2 + (R() - .5) * 60)} ${f1(q[0])},${f1(q[1])}" fill="none" stroke="${A}" stroke-width="1.6" opacity=".4"/>`; if (R() < .25) o += `<circle cx="${f1((p[0] + q[0]) / 2)}" cy="${f1((p[1] + q[1]) / 2)}" r="3" fill="${Y}" ${glow}/>`; } }));
    pts.forEach((p, i) => { const hot = i % 5 === 0; o += `<circle cx="${f1(p[0])}" cy="${f1(p[1])}" r="${f1(hot ? 11 : 5 + R() * 4)}" fill="${hot ? '#fbbf24' : A}" ${glow}/>`; });
  } else if (theme === 'spike') {
    for (let r = 0; r < 12; r++) { const y = 54 + r * 18; o += `<line x1="50" y1="${y + 5}" x2="400" y2="${y + 5}" stroke="${L}" stroke-width=".6" opacity=".25"/>`; for (let x = 50; x < 400; x += 6) if (R() < .12 + (Math.abs(x - 230) < 40 ? .3 : 0)) o += `<line x1="${x}" y1="${y}" x2="${x}" y2="${y + 11}" stroke="${r % 3 === 0 ? A : L}" stroke-width="2"/>`; }
    const lay = [[440, 4], [520, 5], [600, 3]], nodes = lay.map(([x, n]) => Array.from({ length: n }, (_, i) => [x, 70 + (i + .5) * (190 / n)]));
    for (let a = 0; a < 2; a++) nodes[a].forEach(p => nodes[a + 1].forEach(q => o += `<line x1="${p[0]}" y1="${f1(p[1])}" x2="${q[0]}" y2="${f1(q[1])}" stroke="${A}" stroke-width="${f1(.6 + R() * 2)}" opacity=".45"/>`));
    nodes.flat().forEach(p => o += `<circle cx="${p[0]}" cy="${f1(p[1])}" r="8" fill="${A}" ${glow}/>`);
    let d = 'M50,320'; for (let x = 50; x <= 600; x += 5) { const sp = R() < .05; d += sp ? `L${x},282L${x + 2},335` : `L${x},${f1(320 - (x % 60) / 6)}`; }
    o += `<path d="${d}" fill="none" stroke="${A}" stroke-width="2" ${glow}/>`;
  } else if (theme === 'yz') {
    const cx = 320, cy = 175;
    for (let i = 0; i < 18; i++) {
      const side = i % 4, off = -45 + (Math.floor(i / 4) % 5) * 22, len = 60 + R() * 120;
      let x0, y0, x1, y1, x2, y2;
      if (side === 0) { x0 = cx + off; y0 = cy - 70; x1 = x0; y1 = y0 - 30; x2 = x1 + (R() - .5) * len * 2; y2 = y1 - 20 - R() * 40; }
      if (side === 1) { x0 = cx + off; y0 = cy + 70; x1 = x0; y1 = y0 + 30; x2 = x1 + (R() - .5) * len * 2; y2 = y1 + 10 + R() * 30; }
      if (side === 2) { x0 = cx - 70; y0 = cy + off; x1 = x0 - 40; y1 = y0; x2 = x1 - len; y2 = y1 + (R() - .5) * 60; }
      if (side === 3) { x0 = cx + 70; y0 = cy + off; x1 = x0 + 40; y1 = y0; x2 = x1 + len; y2 = y1 + (R() - .5) * 60; }
      o += `<polyline points="${f1(x0)},${f1(y0)} ${f1(x1)},${f1(y1)} ${f1(x2)},${f1(y1)} ${f1(x2)},${f1(y2)}" fill="none" stroke="${i % 3 ? L : A}" stroke-width="1.8" opacity=".7"/><circle cx="${f1(x2)}" cy="${f1(y2)}" r="5" fill="${A}" ${glow}/>`;
    }
    o += `<rect x="${cx - 70}" y="${cy - 70}" width="140" height="140" rx="16" fill="${st.bg}" stroke="${A}" stroke-width="3" ${glow}/><rect x="${cx - 46}" y="${cy - 46}" width="92" height="92" rx="10" fill="${A}" fill-opacity=".15" stroke="${L}" stroke-width="1.5"/>`;
    o += `<text x="${cx}" y="${cy + 12}" text-anchor="middle" font-family="sans-serif" font-weight="800" font-size="34" fill="${A}">YZ</text>`;
  } else if (theme === 'dalga') {
    for (let x = 40; x < W; x += 40) o += `<line x1="${x}" y1="30" x2="${x}" y2="320" stroke="${L}" stroke-width=".5" opacity=".15"/>`;
    const hot = Math.floor(R() * 5);
    for (let k = 0; k < 5; k++) {
      const y0 = 60 + k * 55, f = [R() * .05 + .02, R() * .15 + .05, R() * .3 + .1], a = [8 + R() * 10, 3 + R() * 6, 1 + R() * 4];
      let d = ''; for (let x = 30; x <= 610; x += 3) d += (x > 30 ? 'L' : 'M') + x + ',' + f1(y0 + a[0] * Math.sin(x * f[0]) + a[1] * Math.sin(x * f[1] + k) + a[2] * Math.sin(x * f[2]));
      o += `<path d="${d}" fill="none" stroke="${k === hot ? A : L}" stroke-width="${k === hot ? 2.8 : 1.4}" opacity="${k === hot ? 1 : .55}" ${k === hot ? glow : ''}/>`;
    }
  } else if (theme === 'goz') {
    const cx = 320, cy = 175;
    for (let i = 0; i < 48; i++) { const a = i / 48 * 6.283, r1 = 120, r2 = 170 + R() * 120; o += `<line x1="${f1(cx + Math.cos(a) * r1)}" y1="${f1(cy + Math.sin(a) * r1 * .6)}" x2="${f1(cx + Math.cos(a) * r2)}" y2="${f1(cy + Math.sin(a) * r2 * .6)}" stroke="${L}" stroke-width="1" opacity=".22"/>`; }
    o += `<path d="M150,${cy} Q${cx},${cy - 125} 490,${cy} Q${cx},${cy + 125} 150,${cy} Z" fill="${st.bg}" stroke="${L}" stroke-width="3"/>`;
    for (let r = 70; r > 20; r -= 8) o += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${A}" stroke-width="3" stroke-dasharray="${f1(4 + R() * 8)} ${f1(3 + R() * 6)}" opacity="${f1(.4 + (70 - r) / 100)}" transform="rotate(${f1(R() * 360)} ${cx} ${cy})"/>`;
    o += `<circle cx="${cx}" cy="${cy}" r="22" fill="#020617" ${glow}/><circle cx="${cx + 9}" cy="${cy - 9}" r="6" fill="#fff" opacity=".9"/>`;
  }

  const lab = String(label).length > 46 ? String(label).slice(0, 44) + '…' : label;
  o += `<rect width="${W}" height="${H}" fill="url(#b${u})"/>`;
  if (lab) o += `<text x="26" y="${H - 42}" font-family="Space Grotesk, Arial, sans-serif" font-weight="700" font-size="24" fill="${st.text}">${esc(lab)}</text>`;
  if (sub) o += `<text x="26" y="${H - 18}" font-family="Inter, Arial, sans-serif" font-size="13" fill="${st.sub}">${esc(sub)}</text>`;
  return o + '</svg>';
}

export function articleVisualSpec(art, articleVisuals, override) {
  const saved = override || articleVisuals[art.id] || {};
  const hub = art.hubs[0], color = (NEURO_ONTOLOGY.hubs[hub] || {}).color || '#8b7cf6';
  return { theme: saved.theme || art.theme || 'beyin', style: saved.style || DEFAULT_STYLE, seed: saved.seed ?? hashStr(art.id), color,
    label: saved.label ?? (art.kids[0] || hub), sub: `${art.sec} · ${hub}` };
}
export function clearVisCache() { visCache.clear(); }

// Kavram balonuna kaydedilen görsel, web sürümüyle aynı biçimde (data URL) saklanır; yedekler iki sürüm arasında taşınabilir.
export const svgDataUrl = svg => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
export function svgFromDataUrl(url) {
  const s = String(url || '');
  const i = s.indexOf(',');
  if (!s.startsWith('data:image/svg+xml') || i < 0) return null;
  const body = s.slice(i + 1);
  if (/;base64,/.test(s.slice(0, i + 1))) { try { return global.atob ? global.atob(body) : null; } catch (e) { return null; } }
  try { return decodeURIComponent(body); } catch (e) { return body; }
}
