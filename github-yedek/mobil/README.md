# NöroZihin — React Native (Expo)

Web sürümünün (`../web/index.html`) React Native ile yeniden tasarlanmış hali; aynı kod tarayıcıda, iOS'ta ve Android'de çalışır. Mantık aynı:
haber akışı, okudukça büyüyen zihin haritası, Leitner bilgi kartları, görsel stüdyo, yedekleme.

## Çalıştırma

```bash
cd mobil
npm install
npx expo start
```

Tarayıcıda açmak için:

```bash
npx expo start --web
```

Telefonda: açılan menüde `i` (iOS Simülatör) ya da `a` (Android) tuşuna bas veya Expo Go ile QR kodu okut.

Web için yayınlanabilir statik site üretmek:

```bash
npx expo export --platform web
```

Çıktı `dist/` klasörüne yazılır; herhangi bir statik barındırmaya yüklenebilir.

## Yapı

| Dosya | İçerik |
|---|---|
| `App.js` | Başlık, istatistikler, yüzen sekme çubuğu, tablet için yan yana düzen |
| `src/data/ontology.js` | Kavram sözlüğü (emoji yerine SVG ikon adları) |
| `src/data/haberler.js` | Hazır Türkçe haber arşivi (web'deki `RAW`) |
| `src/logic/store.js` | Bütün iş mantığı (web'deki fonksiyonların aynısı) ve AsyncStorage kaydı |
| `src/logic/visual.js` | Habere göre SVG sahnesi çizen görsel üretici |
| `src/logic/text.js` | Çeviri, RSS, HTML ayrıştırma, otomatik etiketleme |
| `src/ui/Icon.js` | Emojilerin yerini alan SVG ikon seti |
| `src/ui/kit.js` | Cam kartlar, düğmeler, alt sayfalar, seçim listeleri |
| `src/screens/*` | Haberler, Harita (d3-force), Kartlar, Ayarlar, okuyucu ve stüdyo pencereleri |

## Web sürümünden farklar

- Emojiler tamamen SVG ikonlarla değiştirildi; yeni koyu "nöral gece" teması.
- Web'de SVG görseller tarayıcının kendi motoruyla çizilir (bulanık parıltı dahil); telefonda hız için parıltı daha hafif çizilir.
- Web'de harita fare ile sürüklenir, tekerlekle yakınlaştırılır; yedek ve PNG'ler doğrudan indirilir.
- Haber görsellerinin varsayılan stili *Biyolüminesans* (`src/logic/visual.js` → `DEFAULT_STYLE`).
- Claude içindeki sayfaya özgü güncelleme görevi (Claude Code Remote tetikleyicisi) mobilde yok; güncellemeler doğrudan Neuroscience News akışından çekilir.
- `haberler.js` arşivi Ayarlar → *Büyük haber arşivi* bölümünden dosya seçilerek yüklenir.
- Yedek dosyası web sürümüyle aynı biçimdedir; iki sürüm arasında taşınabilir.
