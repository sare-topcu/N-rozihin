#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
NöroZihin arşiv indirici
========================

Neuroscience News'in (neurosciencenews.com) son 15 yılda yayınladığı haberleri
indirir ve NöroZihin sayfasının okuyabileceği `haberler.js` dosyasını üretir.

Ne indirir?  Her haber için başlık, tarih, bağlantı, kısa özet (sitenin kendi
"excerpt" alanı) ve kategoriler. Haberlerin tam metnini indirmez.

Nasıl çalışır?
  1. Sitenin herkese açık WordPress arayüzünü (wp-json) 100'er haberlik
     sayfalar halinde okur.
  2. Sitenin robots.txt dosyası istekler arasında 10 saniye beklenmesini
     istiyor; betik varsayılan olarak buna uyar. 15 yıl için bu yaklaşık
     1 saat sürer.
  3. Her sayfadan sonra ilerlemeyi `arsiv_ham.json` dosyasına kaydeder.
     Betiği durdurup yeniden çalıştırırsan kaldığı yerden devam eder.
  4. İstersen (--cevir) başlıkları ve özetleri Google'ın ücretsiz çeviri
     servisiyle Türkçeye çevirir. Çeviri de kaldığı yerden devam eder.
     Çevirmezsen sayfa, açtığın haberleri o an kendisi çevirir.

Kullanım (betik, norozihin-v3.html ile AYNI klasörde olmalı):
    python norozihin_arsiv.py                  # son 15 yıl, çevirisiz
    python norozihin_arsiv.py --cevir          # son 15 yıl, Türkçe çeviriyle
    python norozihin_arsiv.py --yil 2          # sadece son 2 yıl
    python norozihin_arsiv.py --deneme         # 2 sayfalık hızlı deneme
    python norozihin_arsiv.py --sadece-js      # internete çıkmadan haberler.js'i yeniden üret

Sadece Python'un kendi kütüphanelerini kullanır; ek kurulum gerekmez (Python 3.8+).
"""

import argparse
import datetime as dt
import html
import json
import os
import re
import ssl
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

# Windows konsolunda Türkçe karakterler bozulmasın
try:
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    sys.stderr.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

API = os.environ.get("NOROZIHIN_API", "https://neurosciencenews.com/wp-json/wp/v2")
CEVIRI_URL = os.environ.get(
    "NOROZIHIN_CEVIRI_URL",
    "https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=tr&dt=t",
)
UA = "NoroZihin-arsiv/1.0 (kisisel ogrenme projesi; Python urllib)"
KLASOR = os.path.dirname(os.path.abspath(__file__))
HAM = os.path.join(KLASOR, "arsiv_ham.json")
CEVIRI_ONBELLEK = os.path.join(KLASOR, "ceviri_onbellek.json")
CIKTI = os.path.join(KLASOR, "haberler.js")


# ---------------------------------------------------------------- yardımcılar

def yaz_json(yol, veri):
    """Dosyayı önce geçici dosyaya yazıp sonra değiştirir; yarıda kalırsa bozulmaz."""
    gecici = yol + ".tmp"
    with open(gecici, "w", encoding="utf-8") as f:
        json.dump(veri, f, ensure_ascii=False)
    os.replace(gecici, yol)


def oku_json(yol, varsayilan):
    try:
        with open(yol, encoding="utf-8") as f:
            return json.load(f)
    except (OSError, ValueError):
        return varsayilan


def temizle(metin):
    """HTML etiketlerini ve kodlarını temizler, boşlukları toparlar."""
    metin = re.sub(r"<[^>]+>", " ", metin or "")
    metin = html.unescape(metin)
    metin = re.sub(r"\s+", " ", metin).strip()
    metin = re.sub(r"\s*(\[…\]|\[\.\.\.\]|Read More.*)$", "", metin).strip()
    return metin


def slug_of(link):
    parca = (link or "").split("?")[0].rstrip("/").split("/")[-1]
    return re.sub(r"[^A-Za-z0-9_-]", "", parca)[:200]


def say(n):
    return f"{n:,}".replace(",", ".")


def sure_yaz(saniye):
    dk = int(saniye // 60)
    return f"{dk // 60} sa {dk % 60} dk" if dk >= 60 else f"{max(dk, 1)} dk"


class AgHatasi(Exception):
    pass


def istek(url, veri=None, deneme=5):
    """GET (veya veri varsa POST) isteği atar; geçici hatalarda bekleyip tekrar dener."""
    bekle = 15
    for i in range(deneme):
        req = urllib.request.Request(url, data=veri, headers={"User-Agent": UA, "Accept": "application/json"})
        try:
            with urllib.request.urlopen(req, timeout=60) as yanit:
                return json.loads(yanit.read().decode("utf-8")), dict(yanit.headers)
        except urllib.error.HTTPError as e:
            govde = ""
            try:
                govde = e.read().decode("utf-8", "replace")[:300]
            except Exception:
                pass
            if e.code == 400 and "invalid_page_number" in govde:
                return [], {}
            if e.code in (429, 500, 502, 503, 504) and i < deneme - 1:
                sonra = int(e.headers.get("Retry-After", "0") or 0) or bekle
                print(f"  Sunucu {e.code} döndü; {sonra} sn bekleyip tekrar deniyorum...")
                time.sleep(sonra)
                bekle *= 2
                continue
            raise AgHatasi(f"HTTP {e.code}: {govde or e.reason}")
        except (urllib.error.URLError, TimeoutError, ConnectionError) as e:
            sebep = getattr(e, "reason", e)
            if isinstance(sebep, ssl.SSLError) or "CERTIFICATE" in str(sebep).upper():
                raise AgHatasi(
                    "SSL sertifika hatası. Mac'te Python klasöründeki 'Install Certificates.command' "
                    "dosyasını bir kez çalıştırıp tekrar dene."
                )
            if i < deneme - 1:
                print(f"  Bağlantı sorunu ({sebep}); {bekle} sn sonra tekrar deniyorum...")
                time.sleep(bekle)
                bekle *= 2
                continue
            raise AgHatasi(f"Bağlantı kurulamadı: {sebep}")
    raise AgHatasi("Çok sayıda başarısız deneme.")


# ---------------------------------------------------------------- indirme

def kategorileri_al(bekleme):
    adlar, sayfa = {}, 1
    while True:
        veri, _ = istek(f"{API}/categories?per_page=100&page={sayfa}&_fields=id,name")
        if not veri:
            break
        for k in veri:
            adlar[str(k["id"])] = temizle(k.get("name", ""))
        if len(veri) < 100:
            break
        sayfa += 1
        time.sleep(bekleme)
    return adlar


def indir(durum, bekleme, sayfa_siniri=None):
    """durum: arsiv_ham.json içeriği. Her sayfadan sonra kaydeder."""
    if not durum.get("kategoriler"):
        print("Kategoriler alınıyor...")
        durum["kategoriler"] = kategorileri_al(bekleme)
        yaz_json(HAM, durum)
        time.sleep(bekleme)

    alanlar = "id,date,link,title,excerpt,categories"
    temel = (f"{API}/posts?per_page=100&orderby=date&order=asc&_fields={alanlar}"
             f"&after={urllib.parse.quote(durum['after'])}&before={urllib.parse.quote(durum['before'])}")
    sayfa = durum.get("sonraki_sayfa", 1)
    toplam_sayfa = durum.get("toplam_sayfa")
    baslangic = time.time()
    yapilan = 0

    while True:
        if sayfa_siniri and yapilan >= sayfa_siniri:
            print(f"Deneme sınırına ulaşıldı ({sayfa_siniri} sayfa).")
            break
        if toplam_sayfa and sayfa > toplam_sayfa:
            break
        veri, basliklar = istek(f"{temel}&page={sayfa}")
        if not veri:
            break
        tp = basliklar.get("X-WP-TotalPages") or basliklar.get("x-wp-totalpages")
        if tp:
            toplam_sayfa = durum["toplam_sayfa"] = int(tp)
        for h in veri:
            link = h.get("link", "")
            if not link:
                continue
            durum["haberler"][str(h["id"])] = {
                "s": slug_of(link),
                "d": (h.get("date") or "")[:10],
                "en": temizle((h.get("title") or {}).get("rendered", "")),
                "ozet": temizle((h.get("excerpt") or {}).get("rendered", ""))[:700],
                "k": [str(c) for c in h.get("categories", [])],
                "u": link,
            }
        sayfa += 1
        yapilan += 1
        durum["sonraki_sayfa"] = sayfa
        yaz_json(HAM, durum)

        kalan = (toplam_sayfa - sayfa + 1) if toplam_sayfa else 0
        gecen = time.time() - baslangic
        tahmin = f", tahmini kalan süre {sure_yaz(gecen / yapilan * kalan)}" if kalan > 0 else ""
        print(f"Sayfa {sayfa - 1}/{toplam_sayfa or '?'} · {say(len(durum['haberler']))} haber{tahmin}")
        if len(veri) < 100:
            break
        time.sleep(bekleme)
    return durum


# ---------------------------------------------------------------- çeviri

def indir_yeni(durum, bekleme):
    """Tamamlanmış bir arşive, en son haberden bu yana yayınlananları ekler."""
    son = max((h["d"] for h in durum["haberler"].values() if h.get("d")), default=durum["after"][:10])
    after = f"{son}T00:00:00"
    alanlar = "id,date,link,title,excerpt,categories"
    temel = f"{API}/posts?per_page=100&orderby=date&order=asc&_fields={alanlar}&after={urllib.parse.quote(after)}"
    once = len(durum["haberler"])
    print(f"Arşiv tamam; {son} sonrası yeni haberler kontrol ediliyor...")
    for sayfa in range(1, 51):
        veri, _ = istek(f"{temel}&page={sayfa}")
        if not veri:
            break
        for h in veri:
            if h.get("link"):
                durum["haberler"][str(h["id"])] = {
                    "s": slug_of(h["link"]), "d": (h.get("date") or "")[:10],
                    "en": temizle((h.get("title") or {}).get("rendered", "")),
                    "ozet": temizle((h.get("excerpt") or {}).get("rendered", ""))[:700],
                    "k": [str(c) for c in h.get("categories", [])], "u": h["link"],
                }
        yaz_json(HAM, durum)
        if len(veri) < 100:
            break
        time.sleep(bekleme)
    print(f"{len(durum['haberler']) - once} yeni haber eklendi.")
    return durum


def cevir_toplu(metinler):
    """Birden fazla kısa metni tek istekte çevirir (satır satır). Başarısızsa None."""
    sorgu = urllib.parse.urlencode({"q": "\n".join(metinler)})
    veri, _ = istek(f"{CEVIRI_URL}&{sorgu}", deneme=3)
    if not isinstance(veri, list) or not veri or not isinstance(veri[0], list):
        return None
    tam = "".join(parca[0] for parca in veri[0] if parca and parca[0])
    satirlar = tam.split("\n")
    if len(satirlar) != len(metinler):
        return None
    return [s.strip() for s in satirlar]


def cevir(durum, bekleme=1.5):
    onbellek = oku_json(CEVIRI_ONBELLEK, {})
    gerekenler = []
    for h in durum["haberler"].values():
        for metin in (h["en"], h["ozet"]):
            metin = metin.replace("\n", " ").strip()
            if metin and metin not in onbellek and metin not in gerekenler:
                gerekenler.append(metin)
    if not gerekenler:
        print("Çevrilecek yeni metin yok.")
        return onbellek
    print(f"{say(len(gerekenler))} metin Türkçeye çevrilecek. Bu uzun sürebilir; istediğin zaman durdurup "
          f"sonra kaldığı yerden devam ettirebilirsin.")

    i, ust_uste_hata, baslangic, yapilan = 0, 0, time.time(), 0
    while i < len(gerekenler):
        paket, boy = [], 0
        while i + len(paket) < len(gerekenler) and len(paket) < 25:
            sonraki = gerekenler[i + len(paket)]
            if paket and boy + len(sonraki) > 1800:
                break
            paket.append(sonraki)
            boy += len(sonraki) + 1
        try:
            sonuc = cevir_toplu(paket)
            if sonuc is None:  # satır sayısı tutmadıysa tek tek çevir
                sonuc = []
                for m in paket:
                    tek = cevir_toplu([m])
                    sonuc.append(tek[0] if tek else "")
                    time.sleep(bekleme)
            for m, t in zip(paket, sonuc):
                if t:
                    onbellek[m] = t
            ust_uste_hata = 0
        except AgHatasi as e:
            ust_uste_hata += 1
            print(f"  Çeviri hatası: {e}")
            if ust_uste_hata >= 4:
                print("Çeviri servisi şu an yanıt vermiyor. Yapılan çeviriler kaydedildi; "
                      "betiği daha sonra --cevir ile tekrar çalıştırırsan kaldığı yerden devam eder.")
                break
            time.sleep(60)
            continue
        i += len(paket)
        yapilan += 1
        if yapilan % 10 == 0 or i >= len(gerekenler):
            yaz_json(CEVIRI_ONBELLEK, onbellek)
            gecen = time.time() - baslangic
            kalan = gecen / i * (len(gerekenler) - i)
            print(f"Çeviri: {say(i)}/{say(len(gerekenler))} metin, tahmini kalan süre {sure_yaz(kalan)}")
        time.sleep(bekleme)
    yaz_json(CEVIRI_ONBELLEK, onbellek)
    return onbellek


# ---------------------------------------------------------------- çıktı

def js_uret(durum, onbellek):
    kat_ad = durum.get("kategoriler", {})
    kat_listesi, kat_index = [], {}
    satirlar, gorulen = [], set()
    haberler = sorted(durum["haberler"].values(), key=lambda h: h["d"], reverse=True)
    for h in haberler:
        if not h["s"] or h["s"] in gorulen:
            continue
        gorulen.add(h["s"])
        idx = []
        for k in h["k"]:
            ad = kat_ad.get(k)
            if not ad or ad.lower() in ("featured", "featured articles"):
                continue
            if ad not in kat_index:
                kat_index[ad] = len(kat_listesi)
                kat_listesi.append(ad)
            idx.append(kat_index[ad])
        en, ozet = h["en"], h["ozet"]
        satir = [h["s"], h["d"], en, ozet, idx, onbellek.get(en.replace("\n", " ").strip(), ""),
                 onbellek.get(ozet.replace("\n", " ").strip(), "")]
        if not h["u"].startswith("https://neurosciencenews.com/" + h["s"]):
            satir.append(h["u"])
        satirlar.append(satir)

    veri = {
        "v": 1,
        "olusturma": dt.datetime.now().isoformat(timespec="seconds"),
        "kaynak": "neurosciencenews.com",
        "aralik": [durum["after"][:10], durum["before"][:10]],
        "kategoriler": kat_listesi,
        "haberler": satirlar,
    }
    gecici = CIKTI + ".tmp"
    with open(gecici, "w", encoding="utf-8") as f:
        f.write("/* NöroZihin arşivi: norozihin_arsiv.py tarafından üretildi. Elle düzenleme. */\n")
        f.write("window.NOROZIHIN_ARSIV = ")
        json.dump(veri, f, ensure_ascii=False, separators=(",", ":"))
        f.write(";\n")
    os.replace(gecici, CIKTI)
    cevrilen = sum(1 for s in satirlar if s[5])
    boyut = os.path.getsize(CIKTI) / 1e6
    print(f"\nhaberler.js hazır: {say(len(satirlar))} haber, {say(cevrilen)} tanesinin başlığı Türkçe, "
          f"{boyut:.1f} MB.")
    print("Şimdi norozihin-v3.html dosyasını (aynı klasörde) Chrome'da aç ya da sayfayı yenile.")


# ---------------------------------------------------------------- ana akış

def main():
    p = argparse.ArgumentParser(description="Neuroscience News arşivini NöroZihin için indirir.")
    p.add_argument("--yil", type=int, default=15, help="Kaç yıl geriye gidilsin (varsayılan 15)")
    p.add_argument("--baslangic", help="Başlangıç tarihi YYYY-AA-GG (--yil yerine)")
    p.add_argument("--cevir", action="store_true", help="Başlık ve özetleri Türkçeye çevir")
    p.add_argument("--bekleme", type=float, default=10.0,
                   help="Site istekleri arası bekleme, saniye (robots.txt 10 istiyor)")
    p.add_argument("--deneme", action="store_true", help="Sadece 2 sayfa indirip dene")
    p.add_argument("--sadece-js", action="store_true", help="İndirmeden, eldeki veriyle haberler.js üret")
    p.add_argument("--sifirla", action="store_true", help="Önceki ilerlemeyi silip baştan başla")
    a = p.parse_args()

    if a.bekleme < 10:
        print("Not: Site robots.txt'te istekler arası 10 sn istiyor; daha kısa bekleme siteyi yorabilir.")

    durum = {} if a.sifirla else oku_json(HAM, {})
    if a.baslangic:
        if not re.fullmatch(r"\d{4}-\d{2}-\d{2}", a.baslangic):
            print("--baslangic tarihi YYYY-AA-GG biçiminde olmalı, örneğin 2012-01-01.")
            return 2
        after = f"{a.baslangic}T00:00:00"
    else:
        bugun = dt.date.today()
        try:
            after = bugun.replace(year=bugun.year - a.yil).isoformat() + "T00:00:00"
        except ValueError:  # 29 Şubat
            after = (bugun.replace(day=28, year=bugun.year - a.yil)).isoformat() + "T00:00:00"
    secim = a.baslangic or f"{a.yil} yil"

    if not a.sadece_js and (not durum or durum.get("secim") != secim):
        if durum:
            print("Tarih aralığı değişti; indirme baştan başlıyor (önceki haberler korunuyor).")
        eski = durum.get("haberler", {}) if durum else {}
        durum = {"secim": secim, "after": after, "before": dt.datetime.now().strftime("%Y-%m-%dT%H:%M:%S"),
                 "sonraki_sayfa": 1, "toplam_sayfa": None, "haberler": eski,
                 "kategoriler": durum.get("kategoriler", {}) if durum else {}}

    try:
        if not a.sadece_js:
            if durum.get("toplam_sayfa") and durum["sonraki_sayfa"] > durum["toplam_sayfa"]:
                durum = indir_yeni(durum, a.bekleme)
            else:
                print(f"{after[:10]} sonrası haberler indiriliyor. İstekler arası {a.bekleme:g} sn beklenecek.")
                print("Durdurmak için Ctrl+C; tekrar çalıştırınca kaldığı yerden devam eder.\n")
                durum = indir(durum, a.bekleme, 2 if a.deneme else None)
        onbellek = cevir(durum) if (a.cevir and durum.get("haberler")) else oku_json(CEVIRI_ONBELLEK, {})
    except KeyboardInterrupt:
        print("\nDurduruldu. İlerleme kaydedildi; elindeki haberlerle haberler.js üretiliyor...")
        onbellek = oku_json(CEVIRI_ONBELLEK, {})
    except AgHatasi as e:
        print(f"\nHata: {e}\nİlerleme kaydedildi; elindeki haberlerle haberler.js üretiliyor...")
        onbellek = oku_json(CEVIRI_ONBELLEK, {})

    if not durum.get("haberler"):
        print("Henüz hiç haber indirilmedi.")
        return 1
    js_uret(durum, onbellek)
    return 0


if __name__ == "__main__":
    sys.exit(main())
