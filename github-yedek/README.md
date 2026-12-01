# 🧠 NöroZihin

Neuroscience News'teki haberleri Türkçeye çevirip özetleyen, her habere göre görsel üreten ve okudukça büyüyen bir **zihin haritası** çıkaran sinirbilim haber uygulaması.

## Klasörler

| Klasör | İçerik |
|---|---|
| `web/` | Web sürümü. `index.html` güncel tasarım (sakin atlas paleti, gazete düzeni, hafif raster künye, sinyal akışlı zihin haritası, fiş kartı görünümlü bilgi kartları, ⌘K komut paleti); `alternate-1.html` alternatif risograf tasarımı (fosforlu pembe/mavi); `klasik.html` önceki v3.2 tasarımı; `ilk-surum.html` ilk hali. Tarayıcıda çift tıklayarak açılır. |
| `scripts/` | `norozihin_arsiv.py`: son 15 yılın haberlerini indirip `haberler.js` arşivi üreten Python betiği. |

## Temel yapı

- **Kavram sözlüğü** (`NEURO_ONTOLOGY`): 9 ana alan (hub) ve onlara bağlı alt kavramlar (Bipolar Bozukluk, Hipokampus, Dopamin Sistemi…).
- **Haber kaydı**: `[id, tarih, bölüm, görsel teması, İngilizce başlık, Türkçe başlık, tek cümle, özet, ana alanlar, alt kavramlar]`.
- **Zihin haritası**: okunan her haber, kavramlarını balon olarak ekler ve bağlantıları güçlendirir.
- **Bilgi kartları**: Leitner aralıklı tekrar (0, 1, 3, 7, 14, 30 gün).
- **Güncelleme**: Neuroscience News'in WordPress akışından yeni haberler çekilir, otomatik çevrilir ve kavramlara göre etiketlenir.

Haber içerikleri [Neuroscience News](https://neurosciencenews.com)'e aittir; uygulama özet ve kaynak bağlantısı gösterir.
