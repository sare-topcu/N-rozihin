# 🧠 NöroZihin

Neuroscience News'teki haberleri Türkçeye çevirip özetleyen, her habere göre görsel üreten ve okudukça büyüyen bir **zihin haritası** çıkaran sinirbilim haber uygulaması.

## Klasörler

| Klasör | İçerik |
|---|---|
| `web/` | Web sürümünün yedeği. `index.html` güncel sürüm (v3.2), `ilk-surum.html` ilk hali. Tarayıcıda çift tıklayarak açılır. |
| `mobil/` | React Native (Expo) sürümü: aynı mantık, SVG ikonlar ve yeni görsel tasarım. Ayrıntılar `mobil/README.md`'de. |
| `scripts/` | `norozihin_arsiv.py`: son 15 yılın haberlerini indirip `haberler.js` arşivi üreten Python betiği. |

## Temel yapı

- **Kavram sözlüğü** (`NEURO_ONTOLOGY`): 9 ana alan (hub) ve onlara bağlı alt kavramlar (Bipolar Bozukluk, Hipokampus, Dopamin Sistemi…).
- **Haber kaydı**: `[id, tarih, bölüm, görsel teması, İngilizce başlık, Türkçe başlık, tek cümle, özet, ana alanlar, alt kavramlar]`.
- **Zihin haritası**: okunan her haber, kavramlarını balon olarak ekler ve bağlantıları güçlendirir.
- **Bilgi kartları**: Leitner aralıklı tekrar (0, 1, 3, 7, 14, 30 gün).
- **Güncelleme**: Neuroscience News'in WordPress akışından yeni haberler çekilir, otomatik çevrilir ve kavramlara göre etiketlenir.

Haber içerikleri [Neuroscience News](https://neurosciencenews.com)'e aittir; uygulama özet ve kaynak bağlantısı gösterir.
