// Ağ ve metin yardımcıları: ücretsiz çeviri, RSS akışı, HTML'den paragraf çıkarma, kavram/sahne tespiti.
// Web sürümündeki fonksiyonların aynısı; tarayıcıya özgü DOMParser yerine küçük bir HTML ayrıştırıcı kullanılır.
import { NEURO_ONTOLOGY, PRIORITY_KIDS } from '../data/ontology';
import { N, NL, AI, P } from '../data/haberler';

export const AY = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
export function fmtDate(d) { const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? `${+m[3]} ${AY[+m[2] - 1]} ${m[1]}` : ''; }
export function fmtDateTime(iso) { const t = Date.parse(iso || ''); if (!t) return ''; const x = new Date(t); return `${x.getDate()} ${AY[x.getMonth()]} ${String(x.getHours()).padStart(2, '0')}:${String(x.getMinutes()).padStart(2, '0')}`; }
export function slugOf(url) { return String(url || '').split('?')[0].replace(/\/+$/, '').split('/').pop().replace(/[^A-Za-z0-9_-]/g, '').slice(0, 200); }
export const firstSentence = s => { const t = String(s || ''); const m = t.match(/^.*?[.!?](\s|$)/); const f = (m ? m[0] : t).trim(); return f.length > 180 ? f.slice(0, 177) + '…' : f; };
export const trNum = n => Number(n).toLocaleString('tr-TR');

/* ---------- HTML → düz metin ---------- */
const ENT = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', hellip: '…', mdash: '—', ndash: '–', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“' };
export function decodeEntities(s) {
  return String(s || '').replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e) => {
    if (e[0] === '#') { const n = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : parseInt(e.slice(1), 10); return isFinite(n) ? String.fromCodePoint(n) : m; }
    return ENT[e.toLowerCase()] ?? m;
  });
}
export const stripTags = html => decodeEntities(String(html || '').replace(/<(script|style)[\s\S]*?<\/\1>/gi, ' ').replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();

// Makale gövdesinden başlık, paragraf, madde ve alıntıları sırayla çıkarır (web: extractBlocks)
export function extractBlocks(html) {
  let h = String(html || '');
  h = h.replace(/<(script|style|iframe|noscript|figure|svg|form|button|video|audio)\b[\s\S]*?<\/\1>/gi, ' ').replace(/<img\b[^>]*>/gi, ' ');
  const out = [];
  const re = /<(h[2-4]|p|li|blockquote)\b[^>]*>([\s\S]*?)<\/\1>/gi;
  let m;
  while ((m = re.exec(h))) {
    const tag = m[1].toLowerCase();
    let inner = m[2];
    if (tag === 'blockquote') inner = inner.replace(/<\/?p\b[^>]*>/gi, ' ');
    if (tag === 'li') inner = inner.replace(/<(ul|ol)\b[\s\S]*?<\/\1>/gi, ' ');
    const t = stripTags(inner);
    if (t.length < 2) continue;
    out.push({ t: /^h\d$/.test(tag) ? 'h' : tag === 'li' ? 'li' : 'p', en: t.slice(0, 2500), tr: '' });
  }
  return out.slice(0, 150);
}

/* ---------- Ücretsiz çeviri ---------- */
export async function translateTextFree(text, from = 'en', to = 'tr') {
  if (!text) return '';
  try {
    const res = await fetch(`https://translate.googleapis.com/translate_a/single?client=gtx&sl=${from}&tl=${to}&dt=t&q=${encodeURIComponent(text)}`);
    const data = await res.json(); return data[0].map(p => p[0]).join('');
  } catch (e) { return text; }
}
export async function translateLines(texts) {
  const out = new Array(texts.length).fill('');
  let i = 0;
  while (i < texts.length) {
    const chunk = []; let len = 0;
    while (i + chunk.length < texts.length && (!chunk.length || len + texts[i + chunk.length].length < 1800)) { len += texts[i + chunk.length].length + 1; chunk.push(String(texts[i + chunk.length]).replace(/\n/g, ' ')); }
    const src = chunk.join('\n'), res = await translateTextFree(src);
    const lines = res.split('\n');
    if (res !== src && lines.length === chunk.length) lines.forEach((l, j) => { out[i + j] = l.trim(); });
    i += chunk.length;
  }
  return out;
}

/* ---------- Otomatik etiketleme ---------- */
export function detectConcepts(text) {
  const t = ' ' + text.toLowerCase() + ' ', hubs = new Set(), kids = new Set();
  for (const [c, d] of Object.entries(NEURO_ONTOLOGY.children)) if (d.keywords.some(k => t.includes(k))) { kids.add(c); hubs.add(d.parent); }
  for (const [h, d] of Object.entries(NEURO_ONTOLOGY.hubs)) if (d.keywords.some(k => t.includes(k))) hubs.add(h);
  if (!hubs.size) hubs.add('Bilişsel Süreçler');
  const kl = [...kids].sort((a, b) => PRIORITY_KIDS.has(b) - PRIORITY_KIDS.has(a)), hl = [...hubs];
  if (kl.length && PRIORITY_KIDS.has(kl[0])) { const p = NEURO_ONTOLOGY.children[kl[0]].parent; hl.splice(hl.indexOf(p), 1); hl.unshift(p); }
  return { hubs: hl.slice(0, 2), kids: kl.slice(0, 3) };
}
export function detectTheme(text) {
  const t = ' ' + String(text).toLowerCase() + ' ';
  const rules = [['uyku', ['sleep','dream','circadian','nap','insomnia']], ['genetik', ['gene','genetic','dna','mutation','apoe']], ['yz', [' ai ','artificial intelligence','chatbot','machine learning','algorithm','chatgpt']],
    ['goz', ['vision','visual','eye','illusion','retina']], ['dalga', ['eeg','music','sound','hearing','voice','wave','speech']], ['spike', ['spiking','neural circuit','firing','model']],
    ['zihin', ['personality','language','psycholog','behavior','body image','social']], ['ag', ['neuron','microglia','synap','circuit','connectivity','cell']]];
  for (const [th, ks] of rules) if (ks.some(k => t.includes(k))) return th;
  return 'beyin';
}
export function secOf(cats) { const c = (cats || []).join(' ').toLowerCase(); return c.includes('neurology') ? NL : (c.includes('artificial intelligence') || /\bai\b/.test(c)) ? AI : c.includes('psychology') ? P : N; }

/* ---------- RSS akışı (rss2json üzerinden) ---------- */
export async function fetchFeedPage(feedUrl) {
  const res = await fetch(`https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(feedUrl)}`);
  const data = await res.json();
  if (!data || data.status !== 'ok' || !Array.isArray(data.items)) throw new Error('feed');
  return data.items;
}
