// Uygulama durumu ve iş mantığı. Web sürümündeki (web/index.html) değişkenler ve fonksiyonlar burada
// aynı adlarla ve aynı kurallarla yaşar; DOM güncellemeleri yerine notify() ile React bileşenleri yenilenir.
// Kalıcı veriler AsyncStorage'da web sürümüyle aynı anahtarlarla (nz3_*) saklanır.
import { useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import * as DocumentPicker from 'expo-document-picker';

import { NEURO_ONTOLOGY, NN } from '../data/ontology';
import { RAW } from '../data/haberler';
import { THEMES, STYLES, articleVisualSpec, clearVisCache } from './visual';
import {
  firstSentence, slugOf, stripTags, extractBlocks, translateTextFree, translateLines,
  detectConcepts, detectTheme, secOf, fetchFeedPage,
} from './text';

/* ---------- Abonelik ---------- */
let version = 0;
const listeners = new Set();
export function notify() { version++; listeners.forEach(l => l()); }
const subscribe = l => { listeners.add(l); return () => listeners.delete(l); };
export function useStore() { useSyncExternalStore(subscribe, () => version); return S; }

/* ---------- Güvenli depolama ---------- */
const KEYS = ['nz3_live2', 'nz3_read', 'nz3_notes', 'nz3_saved', 'nz3_vis', 'nz3_graph', 'nz3_trc', 'nz3_full', 'nz3_olderPage'];
const cache = {};
function load(key, fallback) { const v = cache[key]; return v === undefined || v === null ? fallback : v; }
function store(key, val) { cache[key] = val; AsyncStorage.setItem(key, JSON.stringify(val)).catch(() => {}); }

export const BASE = RAW.map(([id, d, sec, theme, en, tr, k, sum, hubs, kids]) => ({ id, d, sec, theme, en, tr, k, sum, hubs, kids, url: NN + id + '/' }));
export const PAGE = 40;
export const tTitle = a => a.tr || a.en;
export const tK = a => a.k || firstSentence(a.enSum || a.sum || '');
export function searchKey(a) { if (!a._s) a._s = [a.tr, a.en, a.sum, a.k, a.enSum, ...a.hubs, ...a.kids].join(' ').toLocaleLowerCase('tr'); return a._s; }

const OLD2NEW = { '#6366f1':'#8b7cf6','#ec4899':'#f472b6','#3b82f6':'#60a5fa','#f43f5e':'#fb7185','#8b5cf6':'#b197fc','#06b6d4':'#2dd4bf','#f97316':'#fb923c','#84cc16':'#7ed957','#d946ef':'#e879f9','#10b981':'#34d399','#f59e0b':'#fbbf24' };

/* ---------- Durum (web sürümündeki global değişkenler) ---------- */
export const S = {
  ready: false,
  localLive: [], ARCHIVE: [], articles: [], years: [],
  shownCount: PAGE, currentYear: 'ALL', currentFilter: 'ALL', currentView: 'ALL', query: '',
  activeArticleId: null, activeInspectedNodeId: null,
  readArticleIds: [], savedNotes: [], savedIds: [], articleVisuals: {},
  graphData: { nodes: [], links: [] }, graphVersion: 0, fitPending: false,
  navList: null, lastList: [], lastVisible: [],
  busy: false, statusNote: '',
  trCache: {}, fullCache: {}, full: { id: null, blocks: null, status: '', loading: false, showEn: false },
  growth: [],
  mapSize: { w: 400, h: 600 },
  // Bilgi kartları
  fcTab: 'study', studyQueue: [], studyIdx: 0, studyFlipped: false, studyStats: { ok: 0, hard: 0, again: 0 }, editingCard: null,
  // Arayüz
  ui: { tab: 'feed', reader: false, studio: null, addNode: false, drawer: null, toast: null },
};

export async function hydrate() {
  try {
    const pairs = await AsyncStorage.multiGet(KEYS);
    pairs.forEach(([k, v]) => { try { cache[k] = v ? JSON.parse(v) : undefined; } catch (e) { cache[k] = undefined; } });
  } catch (e) {}
  S.localLive = load('nz3_live2', []);
  S.readArticleIds = load('nz3_read', []);
  let notes = load('nz3_notes', []);
  notes = (Array.isArray(notes) ? notes : []).filter(n => n && typeof n.text === 'string');
  notes.forEach(n => { n.concepts = Array.isArray(n.concepts) ? n.concepts : []; if (!n.box) n.box = 1; if (typeof n.due !== 'number') n.due = 0; });
  S.savedNotes = notes;
  S.savedIds = load('nz3_saved', []); if (!Array.isArray(S.savedIds)) S.savedIds = [];
  S.articleVisuals = load('nz3_vis', {});
  S.graphData = load('nz3_graph', { nodes: [], links: [] });
  S.graphData.nodes.forEach(n => { n.articleIds = n.articleIds || []; n.customImage = n.customImage || null;
    const info = NEURO_ONTOLOGY.hubs[n.id] || NEURO_ONTOLOGY.children[n.id]; n.color = info ? info.color : (OLD2NEW[n.color] || n.color); });
  S.fitPending = S.graphData.nodes.length > 0; S.graphVersion++;
  S.trCache = load('nz3_trc', {});
  S.fullCache = load('nz3_full', {});
  try { await loadArchive(); } catch (e) { console.warn('Arşiv yüklenemedi', e); }
  try { rebuildArticles(); } catch (e) { console.error('rebuildArticles', e); }
  S.ready = true; notify();
}

function graphSnapshot() {
  return {
    nodes: S.graphData.nodes.map(n => ({ id:n.id, group:n.group, color:n.color, count:n.count, desc:n.desc, articleIds:n.articleIds || [], customImage:n.customImage || null })),
    links: S.graphData.links.map(l => ({ source: l.source.id || l.source, target: l.target.id || l.target, weight:l.weight || 1, isHubLink:!!l.isHubLink })),
  };
}
export function saveState() {
  store('nz3_graph', graphSnapshot());
  store('nz3_read', S.readArticleIds); store('nz3_notes', S.savedNotes); store('nz3_vis', S.articleVisuals); store('nz3_saved', S.savedIds);
  notify();
}
export function stats() {
  return { read: S.readArticleIds.length, nodes: S.graphData.nodes.length, links: S.graphData.links.length, notes: S.savedNotes.length, due: S.savedNotes.filter(isDue).length };
}
export function toast(msg, ms = 2600) {
  S.ui.toast = { msg, at: Date.now() }; notify();
  clearTimeout(toast._t); toast._t = setTimeout(() => { S.ui.toast = null; notify(); }, ms);
}
/* ---------- Web / yerel dosya yardımcıları ---------- */
export const IS_WEB = Platform.OS === 'web';
async function readPicked(asset) {
  if (IS_WEB) return asset.file ? asset.file.text() : (await fetch(asset.uri)).text();
  return new File(asset.uri).text();
}
export function downloadWeb(filename, blob) {
  const url = URL.createObjectURL(blob), a = document.createElement('a');
  a.href = url; a.download = filename; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
// Web: SVG metnini tuval üzerinden PNG'ye çevirip indirir (web sürümündeki svgToPngBlob).
export function webSvgToPng(svg, filename, w = 1280, h = 800, bg) {
  const img = new window.Image();
  img.onload = () => {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const ctx = c.getContext('2d'); if (bg) { ctx.fillStyle = bg; ctx.fillRect(0, 0, w, h); }
    ctx.drawImage(img, 0, 0, w, h);
    c.toBlob(b => b && downloadWeb(filename, b), 'image/png');
  };
  img.onerror = () => toast('Görsel dışa aktarılamadı.');
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}
const WEB_ARCHIVE_KEY = 'nz3_archive_txt';

export function setUi(patch) { Object.assign(S.ui, patch); notify(); }
// iOS aynı anda iki modal gösteremez: açık bir pencere varsa önce kapatıp kısa süre sonra yenisini aç.
function afterModalsClosed(fn, keep) {
  const u = S.ui, open = (u.reader && keep !== 'reader') || u.studio || u.addNode || u.drawer;
  if (!open) { fn(); return; }
  u.studio = null; u.addNode = false; u.drawer = null; if (keep !== 'reader') u.reader = false;
  notify(); setTimeout(fn, 420);
}

/* ---------- Haber listesi ---------- */
export function rebuildArticles() {
  const map = new Map();
  [...BASE, ...S.localLive, ...S.ARCHIVE].forEach(a => { if (a && a.id && !map.has(a.id)) map.set(a.id, a); });
  S.articles = [...map.values()].sort((a, b) => (b.d || '') < (a.d || '') ? -1 : (b.d || '') > (a.d || '') ? 1 : 0);
  const years = [...new Set(S.articles.map(a => (a.d || '').slice(0, 4)).filter(Boolean))].sort().reverse();
  if (years.length > 2) { S.years = years; if (!years.includes(S.currentYear)) S.currentYear = 'ALL'; }
  else { S.years = []; S.currentYear = 'ALL'; }
  notify();
}
export function setQuery(q) { S.query = q; S.shownCount = PAGE; notify(); }
export function setYear(y) { S.currentYear = y; S.shownCount = PAGE; notify(); }
export function setView(v) { S.currentView = v; S.shownCount = PAGE; notify(); }
export function filterArticles(topic) { S.currentFilter = topic; S.shownCount = PAGE; notify(); }
export function showMore() { S.shownCount += PAGE; notify(); }

export const FEATURED_KIDS = [['Bipolar Bozukluk', 'Bipolar', 'coaster'], ['Şizofreni & Psikoz', 'Psikoz', 'spiral']];
export function filterChips() {
  return [{ key: 'ALL', label: 'Tümü', count: S.articles.length, icon: 'layers' }]
    .concat(FEATURED_KIDS.map(([c, label, icon]) => ({ key: c, label, icon, count: S.articles.filter(a => a.kids.includes(c)).length })))
    .concat(Object.entries(NEURO_ONTOLOGY.hubs).map(([h, d]) => ({ key: h, label: h.split(' ')[0], icon: d.icon, color: d.color, count: S.articles.filter(a => a.hubs.includes(h)).length })));
}
export function computeList() {
  const q = (S.query || '').toLocaleLowerCase('tr').trim();
  const readSet = new Set(S.readArticleIds), savedSet = new Set(S.savedIds);
  const list = S.articles.filter(a => (S.currentFilter === 'ALL' || a.hubs.includes(S.currentFilter) || a.kids.includes(S.currentFilter)) &&
    (S.currentYear === 'ALL' || (a.d || '').startsWith(S.currentYear)) &&
    (S.currentView === 'ALL' || (S.currentView === 'UNREAD' ? !readSet.has(a.id) : savedSet.has(a.id))) &&
    (!q || searchKey(a).includes(q)));
  S.lastList = list;
  const shown = list.slice(0, S.shownCount);
  S.lastVisible = shown;
  return { list, shown, more: list.length - shown.length, readSet, savedSet, q };
}

/* ---------- Büyük arşiv: norozihin_arsiv.py'nin ürettiği haberler.js dosyası ---------- */
const ARCHIVE_FILE = () => new File(Paths.document, 'haberler-arsiv.js');
function parseArchiveText(txt) {
  const s = String(txt || ''), i = s.indexOf('{'), j = s.lastIndexOf('}');
  if (i < 0 || j <= i) return null;
  try { return JSON.parse(s.slice(i, j + 1)); } catch (e) { return null; }
}
async function loadArchive() {
  if (IS_WEB) {
    try { const t = window.localStorage.getItem(WEB_ARCHIVE_KEY); const A = t && parseArchiveText(t); if (A) ingestArchive(A, true); } catch (e) {}
    return;
  }
  try {
    const f = ARCHIVE_FILE();
    if (!f.exists) return;
    const A = parseArchiveText(await f.text());
    if (A) ingestArchive(A, true);
  } catch (e) {}
}
export function ingestArchive(A, silent) {
  if (!A || !Array.isArray(A.haberler)) return 0;
  const cats = Array.isArray(A.kategoriler) ? A.kategoriler : [];
  const str = v => typeof v === 'string' ? v : '';
  const out = [];
  for (const r of A.haberler) {
    if (!Array.isArray(r)) continue;
    const [id, d, en, enSum, ci, tr, trSum, url] = r;
    if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{1,200}$/.test(id) || typeof en !== 'string' || !en) continue;
    const names = (Array.isArray(ci) ? ci : []).map(i => cats[i]).filter(x => typeof x === 'string');
    const text = `${en} ${str(enSum)} ${names.join(' ')}`;
    const c = detectConcepts(text);
    out.push({ id, d: /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : '', en: en.slice(0, 300), enSum: str(enSum).slice(0, 800),
      tr: str(tr).slice(0, 300), sum: str(trSum).slice(0, 1200), k: str(trSum) ? firstSentence(trSum) : '',
      hubs: c.hubs, kids: c.kids, theme: detectTheme(text), sec: secOf(names),
      url: typeof url === 'string' && url.startsWith(NN) ? url : NN + id + '/', arch: true });
  }
  S.ARCHIVE = out; applyTrCache();
  if (!silent) { rebuildArticles(); setNote(`Arşiv yüklendi: ${out.length.toLocaleString('tr-TR')} haber.`); }
  return out.length;
}
export async function importArchive() {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/javascript', 'text/javascript', 'application/json', 'text/plain', '*/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets || !r.assets[0]) return;
  try {
    const txt = await readPicked(r.assets[0]);
    const A = parseArchiveText(txt);
    if (!A || !Array.isArray(A.haberler)) { toast('Bu dosya bir haberler.js arşivi değil.'); return; }
    if (IS_WEB) { try { window.localStorage.setItem(WEB_ARCHIVE_KEY, txt); } catch (e) { toast('Arşiv tarayıcıya sığmadı; yalnızca bu oturumda kullanılacak.'); } }
    else {
      const f = ARCHIVE_FILE();
      if (f.exists) f.delete();
      f.create(); await f.write(txt);
    }
    ingestArchive(A);
  } catch (e) { toast('Arşiv dosyası okunamadı.'); }
}

/* Arşivde Türkçesi olmayan haberleri ekranda göründükçe çevir */
function cachePut(en, tr) {
  if (!en || !tr) return;
  S.trCache[en] = tr;
  const keys = Object.keys(S.trCache);
  if (keys.length > 3000) keys.slice(0, keys.length - 3000).forEach(k => delete S.trCache[k]);
  store('nz3_trc', S.trCache);
}
function applyTrCache() {
  for (const a of S.ARCHIVE) {
    if (!a.tr && S.trCache[a.en]) a.tr = S.trCache[a.en];
    if (!a.sum && a.enSum && S.trCache[a.enSum]) a.sum = S.trCache[a.enSum];
    if (!a.k) a.k = a.sum ? firstSentence(a.sum) : (S.trCache[firstSentence(a.enSum)] || '');
  }
}
let trBusy = false;
export async function autoTranslateVisible() {
  if (trBusy) return;
  const need = S.lastVisible.filter(a => a.arch && !a.tr && !a._trTried).slice(0, 40);
  if (!need.length) return;
  need.forEach(a => { a._trTried = true; });
  trBusy = true;
  try {
    const firsts = need.map(a => firstSentence(a.enSum));
    const out = await translateLines(need.map(a => a.en).concat(firsts));
    need.forEach((a, i) => {
      const t = out[i], k = out[need.length + i];
      if (t) { a.tr = t; cachePut(a.en, t); }
      if (k && !a.k) { a.k = k; cachePut(firsts[i], k); }
      a._s = null;
    });
  } finally { trBusy = false; notify(); }
  if (S.lastVisible.some(a => a.arch && !a.tr && !a._trTried)) autoTranslateVisible();
}

/* ---------- Haber okuyucu ---------- */
export const currentArticle = () => S.articles.find(a => a.id === S.activeArticleId);
export function readArticle(id) {
  if (S.ui.studio || S.ui.addNode || S.ui.drawer) { afterModalsClosed(() => readArticle(id), 'reader'); return; }
  const art = S.articles.find(a => a.id === id); if (!art) return;
  S.activeArticleId = id;
  if (!S.navList || !S.navList.some(a => a.id === id)) S.navList = S.lastList.some(a => a.id === id) ? S.lastList.slice() : null;
  if (!S.readArticleIds.includes(id)) S.readArticleIds.push(id);
  S.growth = updateMindMapWithConcepts(art.hubs, art.kids, id);
  resetFull(art);
  S.ui.reader = true;
  saveState();
  if (art.arch && (!art.tr || (!art.sum && art.enSum))) {
    Promise.all([art.tr || translateTextFree(art.en), art.sum || (art.enSum ? translateTextFree(art.enSum) : '')]).then(([t, s]) => {
      if (t && t !== art.en && !art.tr) { art.tr = t; cachePut(art.en, t); }
      if (s && s !== art.enSum && !art.sum) { art.sum = s; cachePut(art.enSum, s); if (!art.k) art.k = firstSentence(s); }
      art._s = null; art._trTried = true; notify();
    });
  }
}
export function closeReader() { S.ui.reader = false; S.navList = null; notify(); }
export function rerollArticleVisual() {
  const art = currentArticle(); if (!art) return;
  S.articleVisuals[art.id] = { ...(S.articleVisuals[art.id] || {}), seed: articleVisualSpec(art, S.articleVisuals).seed + 1 };
  saveState();
}
export function toggleSaved(id) {
  if (!id) return;
  const i = S.savedIds.indexOf(id);
  if (i >= 0) S.savedIds.splice(i, 1); else S.savedIds.unshift(id);
  saveState();
  toast(i >= 0 ? 'Kayıttan çıkarıldı' : 'Kaydedildi; “Kaydettiklerim” görünümünde bulabilirsin');
}
function navSource() { return S.navList && S.navList.some(a => a.id === S.activeArticleId) ? S.navList : S.articles; }
export function navState() {
  const list = navSource(), i = list.findIndex(a => a.id === S.activeArticleId);
  return { prev: i > 0, next: i >= 0 && i < list.length - 1 };
}
export function stepArticle(dir) {
  const list = navSource(), i = list.findIndex(a => a.id === S.activeArticleId), next = list[i + dir];
  if (i < 0 || !next) return;
  readArticle(next.id);
}

/* ---------- Makalenin tamamı ---------- */
export const gtUrl = u => `https://translate.google.com/translate?sl=en&tl=tr&hl=tr&u=${encodeURIComponent(u)}`;
function resetFull(art) {
  const c = S.fullCache[art.id];
  if (c && Array.isArray(c.blocks)) S.full = { id: art.id, blocks: c.blocks, status: 'Daha önce çevirdiğin metin (otomatik çeviri).', loading: false, done: true, showEn: S.full.showEn };
  else S.full = { id: art.id, blocks: null, status: 'Makalenin tamamını Neuroscience News\'ten alıp paragraf paragraf Türkçeye çevirir (otomatik çeviri).', loading: false, done: false, showEn: S.full.showEn };
}
export function toggleFullEn() { S.full.showEn = !S.full.showEn; notify(); }
export async function loadFullText() {
  const art = currentArticle(); if (!art) return;
  const id = art.id, mine = () => S.activeArticleId === id;
  const set = p => { if (mine()) { Object.assign(S.full, p); notify(); } };
  set({ loading: true, status: 'Makale indiriliyor…' });
  try {
    const slug = slugOf(art.url) || id;
    const res = await fetch(`${NN}wp-json/wp/v2/posts?slug=${encodeURIComponent(slug)}&_fields=content`);
    if (!res.ok) throw new Error('http');
    const data = await res.json();
    const html = Array.isArray(data) && data[0] && data[0].content && data[0].content.rendered;
    const blocks = html ? extractBlocks(html) : [];
    if (!blocks.length) throw new Error('bos');
    set({ blocks, status: 'Çevriliyor… %0' });
    let i = 0;
    while (i < blocks.length) {
      const chunk = []; let len = 0;
      while (i + chunk.length < blocks.length && (!chunk.length || len + blocks[i + chunk.length].en.length < 1800)) { len += blocks[i + chunk.length].en.length + 1; chunk.push(blocks[i + chunk.length].en); }
      const src = chunk.join('\n'), out = await translateTextFree(src), lines = out.split('\n');
      if (out !== src && lines.length === chunk.length) lines.forEach((l, j) => { blocks[i + j].tr = l.trim(); });
      else for (let j = 0; j < chunk.length; j++) { const t = await translateTextFree(chunk[j]); if (t && t !== chunk[j]) blocks[i + j].tr = t.trim(); }
      i += chunk.length;
      set({ blocks: blocks.slice(), status: `Çevriliyor… %${Math.round(i / blocks.length * 100)}` });
    }
    const ok = blocks.filter(b => b.tr).length;
    if (ok) {
      S.fullCache[id] = { at: Date.now(), blocks };
      const keys = Object.keys(S.fullCache).sort((a, b) => (S.fullCache[b].at || 0) - (S.fullCache[a].at || 0));
      keys.slice(25).forEach(k => delete S.fullCache[k]);
      store('nz3_full', S.fullCache);
    }
    set({ loading: false, done: !!ok, blocks: blocks.slice(),
      status: ok === blocks.length ? 'Makalenin tamamı Türkçeye çevrildi (otomatik çeviri).'
        : ok ? 'Bazı paragraflar çevrilemedi; onlar İngilizce gösteriliyor.'
        : 'Çeviri servisine ulaşılamadı; metin İngilizce gösteriliyor. Biraz sonra tekrar dene.' });
  } catch (e) {
    set({ loading: false, status: 'Makale metni alınamadı. “Google Çeviri ile aç” ile Türkçesini okuyabilirsin.' });
  }
}

/* ---------- Güncelleme: Neuroscience News akışı + otomatik çeviri ---------- */
export function setNote(msg) { S.statusNote = msg; notify(); }
function setBusy(on) { S.busy = on; notify(); }
export async function requestUpdate(mode) {
  if (S.busy) return;
  return mode === 'older' ? fetchOlderDirect() : fetchNewDirect();
}
async function itemsToArticles(items, label) {
  const known = new Set(S.articles.map(a => a.id));
  const fresh = items.filter(it => it && it.link && String(it.link).startsWith(NN) && !known.has(slugOf(it.link)));
  return Promise.all(fresh.map(async it => {
    const enSum = stripTags(it.description || '').slice(0, 500);
    const all = `${it.title} ${enSum} ${(it.categories || []).join(' ')}`, c = detectConcepts(all);
    const [tr, sum] = await Promise.all([translateTextFree(it.title), translateTextFree(enSum)]);
    const first = (sum.match(/^.*?[.!?](\s|$)/) || [sum])[0].trim();
    return { id: slugOf(it.link), url: it.link, d: String(it.pubDate || '').slice(0, 10), sec: label || secOf(it.categories), theme: detectTheme(all),
      en: it.title, enSum, tr, sum, k: first.length > 180 ? first.slice(0, 177) + '…' : first, hubs: c.hubs, kids: c.kids, fresh: true };
  }));
}
function addLocal(arts) { if (!arts.length) return; S.localLive = [...arts, ...S.localLive].slice(0, 400); store('nz3_live2', S.localLive); rebuildArticles(); }
async function fetchNewDirect() {
  setBusy(true); setNote('Neuroscience News akışı okunuyor…');
  try {
    let added = [];
    for (let p = 1; p <= 3; p++) {
      const items = await fetchFeedPage(p === 1 ? NN + 'feed/' : `${NN}feed/?paged=${p}`);
      const arts = await itemsToArticles(items); added = added.concat(arts); addLocal(arts);
      if (arts.length < items.length) break;
    }
    setNote(added.length ? `${added.length} yeni haber eklendi (otomatik çeviri).` : 'Yeni haber yok; akış güncel.');
  } catch (e) {
    setNote('Neuroscience News akışına ulaşılamadı. İnternet bağlantını kontrol edip tekrar dene.');
  } finally { setBusy(false); }
}
async function fetchOlderDirect() {
  setBusy(true); setNote('Eski haberler aranıyor…');
  let page = load('nz3_olderPage', 2), added = [];
  try {
    for (let i = 0; i < 6 && added.length < 6 && page <= 80; i++, page++) {
      const items = await fetchFeedPage(`${NN}feed/?paged=${page}`);
      if (!items.length) break;
      const arts = await itemsToArticles(items); added = added.concat(arts); addLocal(arts);
    }
    store('nz3_olderPage', page);
    setNote(added.length ? `${added.length} eski haber eklendi (otomatik çeviri).` : 'Bu sayfalarda yeni bir haber bulunamadı; tekrar basınca daha eskilere bakılır.');
  } catch (e) {
    setNote('Neuroscience News akışına ulaşılamadı.');
  } finally { setBusy(false); }
}
export async function searchLiveTopic() {
  const q = (S.query || '').trim();
  if (!q) { toast('Önce aramak istediğin konuyu yaz.'); return; }
  if (S.busy) return;
  setBusy(true); setNote(`“${q}” aranıyor…`);
  try {
    const en = await translateTextFree(q, 'tr', 'en');
    const items = await fetchFeedPage(`${NN}?s=${encodeURIComponent(en)}&feed=rss2`);
    const arts = await itemsToArticles(items, `Arama: ${q}`); addLocal(arts);
    setNote(arts.length ? `${arts.length} haber eklendi.` : 'Aramada yeni haber çıkmadı.');
  } catch (e) { setNote('Arama yapılamadı; Neuroscience News akışına ulaşılamadı.'); }
  finally { setBusy(false); }
}
export function dateRange() {
  let mn = '', mx = '';
  for (const a of S.articles) { if (!a.d) continue; if (!mn || a.d < mn) mn = a.d; if (!mx || a.d > mx) mx = a.d; }
  return { mn, mx };
}

/* ---------- Zihin haritası ---------- */
export function getNodeRadius(d) { return Math.min((d.group === 'hub' ? 28 : 19) + (d.count - 1) * 7, 74); }
function graphChanged() { S.graphVersion++; }
export function updateMindMapWithConcepts(hubs, kids, articleId) {
  const msgs = [];
  const { w: width, h: height } = S.mapSize;
  const touch = (name, group, info, nearId) => {
    const n = S.graphData.nodes.find(x => x.id === name);
    if (n) { n.count++; if (articleId && !n.articleIds.includes(articleId)) n.articleIds.push(articleId); msgs.push({ kind: 'grow', name, count: n.count }); }
    else {
      const near = nearId && S.graphData.nodes.find(x => x.id === nearId && isFinite(x.x));
      const pos = S.graphData.nodes.filter(x => isFinite(x.x));
      const cx = near ? near.x : pos.length ? pos.reduce((s, x) => s + x.x, 0) / pos.length : width / 2;
      const cy = near ? near.y : pos.length ? pos.reduce((s, x) => s + x.y, 0) / pos.length : height / 2;
      S.graphData.nodes.push({ id:name, group, color:info.color, count:1, desc:info.desc, articleIds: articleId ? [articleId] : [], customImage:null, x: cx + (Math.random() - .5) * 90, y: cy + (Math.random() - .5) * 90 });
      msgs.push({ kind: 'new', name }); S.fitPending = true;
    }
  };
  hubs.forEach(h => touch(h, 'hub', NEURO_ONTOLOGY.hubs[h] || { color:'#8b7cf6', desc:'Araştırma alanı.' }));
  for (let i = 0; i < hubs.length; i++) for (let j = i + 1; j < hubs.length; j++) addOrStrengthenLink(hubs[i], hubs[j], true);
  kids.forEach(c => {
    const info = NEURO_ONTOLOGY.children[c]; if (!info) return;
    if (!S.graphData.nodes.some(n => n.id === info.parent)) touch(info.parent, 'hub', NEURO_ONTOLOGY.hubs[info.parent]);
    touch(c, 'child', info, info.parent);
    addOrStrengthenLink(info.parent, c, false);
    if (info.secondaryParent && S.graphData.nodes.some(n => n.id === info.secondaryParent)) addOrStrengthenLink(info.secondaryParent, c, false);
  });
  graphChanged();
  return msgs;
}
function addOrStrengthenLink(a, b, isHubLink) {
  const ex = S.graphData.links.find(l => { const s = l.source.id || l.source, t = l.target.id || l.target; return (s === a && t === b) || (s === b && t === a); });
  if (ex) ex.weight = (ex.weight || 1) + 1; else S.graphData.links.push({ source:a, target:b, weight:1, isHubLink });
}
export function openNodeDrawer(id) {
  if (!S.graphData.nodes.some(n => n.id === id)) return;
  afterModalsClosed(() => { S.activeInspectedNodeId = id; S.ui.drawer = id; notify(); });
}
export function closeNodeDrawer() { S.ui.drawer = null; notify(); }
export function relatedArticles(id) {
  const node = S.graphData.nodes.find(n => n.id === id); if (!node) return [];
  return S.articles.filter(a => node.articleIds.includes(a.id) || (S.readArticleIds.includes(a.id) && (a.hubs.includes(id) || a.kids.includes(id))));
}
export function createCustomNode({ name, type, parent, desc }) {
  name = (name || '').trim(); if (!name) return false;
  const [group, color] = type.split('|');
  desc = (desc || '').trim() || 'Kendi eklediğin kavram.';
  const { w: width, h: height } = S.mapSize;
  const ex = S.graphData.nodes.find(n => n.id.toLocaleLowerCase('tr') === name.toLocaleLowerCase('tr'));
  const near = parent && S.graphData.nodes.find(n => n.id === parent);
  if (ex) ex.count++; else { S.graphData.nodes.push({ id:name, group, color, count:1, desc, articleIds:[], customImage:null, x:(near ? near.x : width / 2) + (Math.random() - .5) * 80, y:(near ? near.y : height / 2) + (Math.random() - .5) * 80 }); S.fitPending = true; }
  if (parent && parent !== name) addOrStrengthenLink(parent, ex ? ex.id : name, group === 'hub');
  graphChanged(); saveState();
  return true;
}
export function resetMindMap() {
  S.graphData = { nodes: [], links: [] }; S.readArticleIds = [];
  graphChanged(); S.ui.drawer = null; saveState(); toast('Harita ve okuma geçmişi sıfırlandı');
}

/* ---------- Bilgi kartları: aralıklı tekrar (Leitner kutuları) ---------- */
export const DAY = 864e5, INTERVALS = [0, 1, 3, 7, 14, 30];   // kutu 1..5'teyken "Biliyorum" denince kaç gün sonra sorulsun
export const isDue = n => !n.due || n.due <= Date.now();
const newCard = o => ({ id: 'note-' + Date.now() + '-' + Math.floor(Math.random() * 1e4), date: new Date().toLocaleDateString('tr-TR'), box: 1, due: 0, reviews: 0, concepts: [], ...o });
export function cardHub(n) {
  for (const c of n.concepts || []) { if (NEURO_ONTOLOGY.hubs[c]) return c; if (NEURO_ONTOLOGY.children[c]) return NEURO_ONTOLOGY.children[c].parent; }
  return null;
}
export const cardIcon = n => { const h = cardHub(n); return h ? NEURO_ONTOLOGY.hubs[h].icon : 'brain'; };
export const cardColor = n => { const h = cardHub(n); return h ? NEURO_ONTOLOGY.hubs[h].color : '#8b7cf6'; };
export const cardFront = n => n.front || n.sourceTitle || 'Not';
export function dueLabel(n) {
  if (isDue(n)) return 'bugün';
  const d = Math.round((n.due - Date.now()) / DAY);
  return d <= 1 ? 'yarın' : `${d} gün sonra`;
}
export function saveNoteFromDrawer(text) {
  text = (text || '').trim(); const id = S.activeInspectedNodeId;
  if (!text || !id) return false;
  S.savedNotes.unshift(newCard({ text, front: `${id}: bu kavram hakkında ne biliyorsun?`, concepts: [id], sourceTitle: id }));
  saveState(); toast('Kart eklendi'); return true;
}
export function saveNoteFromArticle(front, back) {
  const text = (back || '').trim();
  if (!text || !S.activeArticleId) { if (!text) toast('Önce kartın arka yüzünü (cevabı) yaz.'); return false; }
  const art = currentArticle();
  S.savedNotes.unshift(newCard({ text, front: (front || '').trim() || (art ? tTitle(art) : ''), concepts: art ? [...art.hubs, ...art.kids] : [], sourceTitle: art ? tTitle(art) : 'Haber notu', artId: art ? art.id : '' }));
  saveState(); toast('Kart eklendi; “Kartlar” sekmesinden çalışabilirsin'); return true;
}
export function autoCardFromArticle() {
  const art = currentArticle(); if (!art) return;
  if (S.savedNotes.some(n => n.auto && n.artId === art.id)) { toast('Bu haber için zaten otomatik bir kart var.'); return; }
  const k = tK(art), sum = art.sum || art.enSum || '';
  S.savedNotes.unshift(newCard({ auto: true, artId: art.id, front: `${tTitle(art)}\n\nBu çalışmanın ana bulgusu ne?`,
    text: sum && sum !== k ? `${k}\n\n${sum}` : k, concepts: [...art.hubs, ...art.kids], sourceTitle: tTitle(art) }));
  saveState(); toast('Kart hazır: ön yüzde soru, arkada ana bulgu');
}
export function openFlashcards(tab) {
  S.editingCard = null;
  S.fcTab = tab || (S.savedNotes.some(isDue) ? 'study' : 'all');
  if (S.fcTab === 'study') startStudy();
  S.ui.tab = 'cards'; notify();
}
export function startStudy(all) {
  const pool = all ? S.savedNotes.slice().sort(() => Math.random() - .5) : S.savedNotes.filter(isDue).sort((a, b) => (a.due || 0) - (b.due || 0));
  S.studyQueue = pool.map(n => n.id); S.studyIdx = 0; S.studyFlipped = false; S.studyStats = { ok: 0, hard: 0, again: 0 };
  notify();
}
export function setFcTab(t) { S.fcTab = t; S.editingCard = null; if (t === 'study') startStudy(); notify(); }
export function flipStudy() { S.studyFlipped = !S.studyFlipped; notify(); }
export function gradeCard(g) {
  const n = S.savedNotes.find(x => x.id === S.studyQueue[S.studyIdx]); if (!n) return;
  const now = Date.now();
  if (g === 0) { n.box = 1; n.due = now; S.studyQueue.push(n.id); S.studyStats.again++; }
  else if (g === 1) { n.box = Math.max(1, n.box || 1); n.due = now + DAY; S.studyStats.hard++; }
  else { const old = n.box || 1; n.box = Math.min(5, old + 1); n.due = now + INTERVALS[old] * DAY; S.studyStats.ok++; }
  n.reviews = (n.reviews || 0) + 1;
  S.studyIdx++; S.studyFlipped = false; saveState();
}
export function setEditingCard(id) { S.editingCard = id; notify(); }
export function saveCardEdit(id, front, back) {
  const n = S.savedNotes.find(x => x.id === id); if (!n) return;
  front = (front || '').trim(); back = (back || '').trim();
  if (!back) { toast('Arka yüz boş olamaz.'); return; }
  n.front = front; n.text = back; S.editingCard = null; saveState(); toast('Kart güncellendi');
}
export function deleteCard(id) { S.savedNotes = S.savedNotes.filter(n => n.id !== id); saveState(); toast('Kart silindi'); }

/* ---------- Görsel stüdyo ---------- */
export function openVisualStudio(articleId = null, nodeId = null) {
  if (!S.articles.length) return;
  const studio = { articleId: articleId || S.activeArticleId || S.articles[0].id, nodeId };
  if (S.ui.reader) S.navList = null;
  afterModalsClosed(() => { S.ui.studio = studio; notify(); });
}
export function openVisualStudioForNode(nodeId) {
  const node = S.graphData.nodes.find(n => n.id === nodeId);
  const art = node && S.articles.find(a => node.articleIds.includes(a.id));
  openVisualStudio(art ? art.id : null, nodeId);
}
export function attachVisual({ artId, spec, nodeId, dataUrl }) {
  S.articleVisuals[artId] = { seed: spec.seed, theme: spec.theme, style: spec.style, label: spec.label };
  const node = S.graphData.nodes.find(n => n.id === nodeId);
  if (node) node.customImage = dataUrl;
  graphChanged(); saveState();
  toast(node ? `Görsel “${node.id}” balonuna ve habere kaydedildi` : 'Görsel habere kaydedildi');
  if (node) openNodeDrawer(node.id); else { S.ui.studio = null; notify(); }
}

/* ---------- Dosya paylaşma, yedekleme ve geri yükleme ---------- */
export async function shareFile(uri, mimeType) {
  try {
    if (!(await Sharing.isAvailableAsync())) { toast('Bu cihazda paylaşma kullanılamıyor.'); return; }
    await Sharing.shareAsync(uri, { mimeType, dialogTitle: 'NöroZihin' });
  } catch (e) { toast('Dosya paylaşılamadı.'); }
}
export async function exportBackup() {
  const data = { app: 'NöroZihin', v: 1, at: new Date().toISOString(), graph: graphSnapshot(), read: S.readArticleIds, notes: S.savedNotes, saved: S.savedIds, vis: S.articleVisuals };
  const name = `norozihin-yedek-${new Date().toISOString().slice(0, 10)}.json`;
  if (IS_WEB) { downloadWeb(name, new Blob([JSON.stringify(data)], { type: 'application/json' })); return; }
  try {
    const f = new File(Paths.cache, `norozihin-yedek-${new Date().toISOString().slice(0, 10)}.json`);
    if (f.exists) f.delete();
    f.create(); await f.write(JSON.stringify(data));
    await shareFile(f.uri, 'application/json');
  } catch (e) { toast('Yedek dosyası hazırlanamadı.'); }
}
export async function importBackup() {
  const r = await DocumentPicker.getDocumentAsync({ type: ['application/json', '*/*'], copyToCacheDirectory: true });
  if (r.canceled || !r.assets || !r.assets[0]) return;
  const asset = r.assets[0];
  if (asset.size && asset.size > 25e6) { toast('Bu dosya bir yedek için fazla büyük.'); return; }
  let txt;
  try { txt = await readPicked(asset); } catch (e) { toast('Dosya okunamadı.'); return; }
  let d; try { d = JSON.parse(txt); } catch (e) { d = null; }
  if (!d || d.app !== 'NöroZihin') { toast('Bu dosya bir NöroZihin yedeği değil.'); return; }
  const str = (v, n) => typeof v === 'string' ? v.slice(0, n) : '';
  const strArr = v => Array.isArray(v) ? v.filter(x => typeof x === 'string').map(x => x.slice(0, 200)) : [];
  let addedCards = 0, addedNodes = 0;
  const { w: width, h: height } = S.mapSize;
  // kartlar
  const have = new Set(S.savedNotes.map(n => n.id));
  (Array.isArray(d.notes) ? d.notes : []).forEach(n => {
    if (!n || typeof n.text !== 'string' || typeof n.id !== 'string' || have.has(n.id)) return;
    S.savedNotes.push({ id: n.id.slice(0, 80), text: n.text.slice(0, 4000), front: str(n.front, 400), concepts: strArr(n.concepts).slice(0, 8),
      sourceTitle: str(n.sourceTitle, 300), date: str(n.date, 40), artId: str(n.artId, 200), auto: !!n.auto,
      box: Math.min(5, Math.max(1, parseInt(n.box, 10) || 1)), due: typeof n.due === 'number' && isFinite(n.due) ? n.due : 0, reviews: parseInt(n.reviews, 10) || 0 });
    have.add(n.id); addedCards++;
  });
  // okunanlar ve kayıtlılar
  S.readArticleIds = [...new Set([...S.readArticleIds, ...strArr(d.read)])];
  S.savedIds = [...new Set([...S.savedIds, ...strArr(d.saved)])];
  // görseller
  if (d.vis && typeof d.vis === 'object') Object.entries(d.vis).forEach(([id, v]) => {
    if (!v || typeof v !== 'object' || S.articleVisuals[id]) return;
    S.articleVisuals[id.slice(0, 200)] = { seed: typeof v.seed === 'number' ? v.seed : undefined, theme: THEMES[v.theme] ? v.theme : undefined, style: STYLES[v.style] ? v.style : undefined, label: typeof v.label === 'string' ? v.label.slice(0, 80) : undefined };
  });
  // harita
  const g = d.graph || {};
  (Array.isArray(g.nodes) ? g.nodes : []).forEach(n => {
    if (!n || typeof n.id !== 'string' || !n.id.trim()) return;
    const img = typeof n.customImage === 'string' && n.customImage.startsWith('data:image/svg+xml') && n.customImage.length < 400000 ? n.customImage : null;
    const ex = S.graphData.nodes.find(x => x.id === n.id);
    if (ex) { ex.count = Math.max(ex.count, parseInt(n.count, 10) || 1); ex.articleIds = [...new Set([...(ex.articleIds || []), ...strArr(n.articleIds)])]; if (!ex.customImage && img) ex.customImage = img; return; }
    const info = NEURO_ONTOLOGY.hubs[n.id] || NEURO_ONTOLOGY.children[n.id];
    S.graphData.nodes.push({ id: n.id.slice(0, 80), group: n.group === 'hub' ? 'hub' : 'child', color: info ? info.color : (/^#[0-9a-f]{6}$/i.test(n.color) ? n.color : '#8b7cf6'),
      count: Math.max(1, parseInt(n.count, 10) || 1), desc: str(n.desc, 400), articleIds: strArr(n.articleIds), customImage: img,
      x: width / 2 + (Math.random() - .5) * 200, y: height / 2 + (Math.random() - .5) * 200 });
    addedNodes++;
  });
  const ids = new Set(S.graphData.nodes.map(n => n.id));
  (Array.isArray(g.links) ? g.links : []).forEach(l => {
    if (!l || !ids.has(l.source) || !ids.has(l.target) || l.source === l.target) return;
    const ex = S.graphData.links.find(x => { const s = x.source.id || x.source, t = x.target.id || x.target; return (s === l.source && t === l.target) || (s === l.target && t === l.source); });
    if (ex) ex.weight = Math.max(ex.weight || 1, parseInt(l.weight, 10) || 1);
    else S.graphData.links.push({ source: l.source, target: l.target, weight: Math.max(1, parseInt(l.weight, 10) || 1), isHubLink: !!l.isHubLink });
  });
  S.fitPending = true; graphChanged(); clearVisCache(); saveState(); rebuildArticles();
  toast(`Yedek yüklendi: ${addedCards} yeni kart, ${addedNodes} yeni balon eklendi.`, 3500);
}

