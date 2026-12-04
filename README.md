# SPIKE.gg — Espor İstatistik Platformu (MVP)

Rekabetçi oyunlar (Valorant) için canlı maç skorları, turnuva takvimleri, oyuncu
istatistikleri ve ajan meta analizi sunan bir platform.

> **Proje durumu:** Ana sayfa artık mock veriyle değil, **gerçek ve güncel**
> verilerle çalışır: veri `vlr.gg` (program, sonuçlar, oyuncu istatistikleri) ve
> `Liquipedia` (maç şeridi, takım/turnuva logoları) üzerinden toplanır. Kendi
> veritabanımız ve resmî API'miz hazır olduğunda arayüz değişmeden yalnızca
> adaptör devreye alınır.

## 1. Veri toplama mimarisi (Adapter / Aggregator)

```
vlr.gg ─┐
        ├─► SourceAdapter.load() ─► UnifiedMatch / UnifiedPlayerStats
Liquipedia ─┘                              │
                                            ▼
                              tekilleştirme + birleştirme (dedupe)
                                            │
                                            ▼
                                 UnifiedEsportsData
                          ┌─────────────────┴─────────────────┐
                          ▼                                   ▼
              Server Component (ISR, 120 sn)        GET /api/esports (JSON)
```

**Katmanlar**

| Katman | Dosya | Görev |
| --- | --- | --- |
| Ortak şema | `src/types/esports.ts` | `UnifiedMatch`, `UnifiedTournament`, `UnifiedTeam`, `UnifiedPlayerStats`, adaptör sözleşmesi |
| Adaptörler | `src/services/aggregator/adapters/` | Kaynağa özgü HTML/JSON ayrıştırma; dış format → ortak şema |
| Normalizasyon | `src/services/aggregator/normalize.ts` | Metin/HTML temizliği, slug, kısa etiket, tarih-ISO, ajan rolü |
| Tekilleştirme | `src/services/aggregator/dedupe.ts` | Aynı maçı/turnuvayı/oyuncuyu birleştirme, ajan meta üretimi |
| Orkestrasyon | `src/services/aggregator/index.ts` | `fetchAggregatedEsportsData()`: paralel çalıştırma, sağlık durumu, fallback |
| Sunum | `src/lib/view.ts` | Birleşik veri → bileşenlerin gördüğü hafif görünüm |

**Çalışma biçimi**

1. **Paralel toplama, hata toleransı.** Adaptörler `Promise.allSettled` ile aynı
   anda çalışır; biri düşerse diğerleri veri vermeye devam eder. Her adaptörün
   sonucu (`ok` / `degraded` / `error` / `disabled`) arayüzdeki "Veri kaynakları"
   panelinde görünür.
2. **Önbellek (ISR).** Sayfa `export const revalidate = 120` ile üretilir; her
   istek kaynağa gitmez. Adaptör istekleri ayrıca `next.revalidate` ile
   önbelleklenir (`fetch` Data Cache): vlr.gg 120 sn, Liquipedia 900 sn.
   Vercel'de bu davranış ek kurulum gerektirmez.
3. **Güvenli yedek (fallback).** Hiçbir kaynak veri veremezse toplayıcı son
   başarılı veri setini `stale: true` ile döndürür; o da yoksa boş ama çökmeyen
   bir veri seti döner. Fonksiyon asla fırlatmaz — sayfa ve API her koşulda
   yanıt verir. **Uydurma veri üretilmez**: bilinmeyen alan `undefined` kalır ve
   arayüzde gösterilmez.
4. **Tekilleştirme.** Aynı maç iki kaynaktan geldiğinde takım kimlikleri (isim
   slug'ı) eşleşmeli ve başlama zamanları en fazla 36 saat ayrı olmalı (saat
   dilimi ve gece yarısı toleransı). Kümede kaynak listesi, kaynak bağlantıları
   ve skor birleşir; zaman/skor için güvenilirlik sırası
   **resmî API > GRID > Liquipedia > vlr.gg**. Turnuvalar ve takım özetleri
   (maç, galibiyet/mağlubiyet, kazanma oranı) toplanan maçlardan kurulur; ajan
   meta, oyuncu satırlarındaki ajan seçim paylarının ortalamasıdır.

**Kaynaklar**

| Adaptör | Ne veriyor | Anahtar | Önbellek |
| --- | --- | --- | --- |
| `SourceAAdapter` (`vlr.gg`) | canlı/yaklaşan/tamamlanan maçlar, turnuva + tur, turnuva görseli, oyuncu istatistikleri (rating, ACS, K/D, KAST, ADR, HS%, ajan payı) | yok | 120 sn |
| `SourceBAdapter` (`Liquipedia`) | yaklaşan ve oynanmış maçlar (UNIX zaman damgası, Bo1/3/5), takım ve turnuva logoları | yok (tanıtıcı gerekir) | 900 sn |
| `SourceCAdapter` (`GRID`) | `allSeries` GraphQL: yaklaşan/canlı/tamamlanan Valorant serileri, turnuva + tur, takım ve turnuva logoları; Series State: gerçek seri skoru, kazanan ve seri durumu | `GRID_API_KEY` | 300 sn (seri) / 60 sn (skor) |
| `OfficialApiAdapter` | şablon: `GET {ESPORTS_OFFICIAL_API_URL}/matches` | `ESPORTS_OFFICIAL_API_KEY` | 60 sn |

**Yeni kaynak eklemek** (arayüz değişmez):

1. `src/services/aggregator/adapters/<kaynak>.ts` içinde `SourceAdapter`
   sözleşmesini uygulayın (`id`, `name`, `homepage`, `revalidateSeconds`,
   `enabled()`, `load()`).
2. Ham yanıtı `UnifiedMatch` / `UnifiedPlayerStats` / `UnifiedTournament`
   tiplerine çevirin; bilinmeyen alanları boş bırakın.
3. Adaptörü `src/services/aggregator/index.ts` içindeki `ADAPTERS` dizisine
   ekleyin. Tekilleştirme, önbellek, sağlık paneli ve arayüz otomatik çalışır.

**Sınırlar / notlar**

- vlr.gg ve Liquipedia'nın herkese açık HTML sayfaları ayrıştırılır; işaretleme
  değişirse kırılganlık adaptörde kalır (tipler ve arayüz etkilenmez).
- vlr.gg saatleri sayfada Orta Avrupa saatiyle (UTC+1) ve yuvarlanmış basar; bu
  yüzden UTC'ye ofsetle çevrilir. Aynı maç Liquipedia'dan da geliyorsa kesin
  zaman damgası tercih edilir.
- Liquipedia API şartları tanıtıcıda iletişim bilgisi ister ve parse istekleri
  arasında en az 2 saniye beklenmesini söyler. Üretimde
  `LIQUIPEDIA_USER_AGENT` **mutlaka** ayarlanmalıdır (900 sn önbellek bu sınırı
  korur).
- Takım/turnuva logoları kaynağın verdiği adresten (Liquipedia `lightmode` /
  `allmode`, GRID CDN) gösterilir; kaynak logo vermiyorsa `public/teams/`
  dosyasına, o da yoksa nötr yer tutucuya düşülür. Liquipedia görselleri dış
  siteden gelen `Referer` başlığını 403 ile reddediyor; bu yüzden `<img>`
  etiketleri `referrerPolicy="no-referrer"` taşır (aksi halde logolar kırık
  görünür).
- GRID Central Data skor taşımaz; canlı/final seri skoru, kazanan ve seri
  durumu GRID **Series State** API'sinden
  (`https://api-op.grid.gg/live-data-feed/series-state/graphql`) alınır. Skor
  sorgusu yalnızca son 24 saatte başlayan en fazla 8 seri için yapılır ve tek
  POST'ta alias'larla sorulur; Series State yanıt vermezse seri skorsız gösterilir
  (skor uydurulmaz) ve sağlık panelinde uyarı yazılır. Central Data'da seri
  durumu yoktur: gelecekteki seriler yaklaşan, 3 saatten eski seriler tamamlanan
  sayılır; arada başlayan seri ancak Series State yanıt verirse listeye canlı
  olarak girer.
- GRID Open Access anahtarı `teams` / `team` / `players.imageUrl` sorgularını
  reddeder ("Requester forbidden"). Bu yüzden takım listesi ve oyuncu fotoğrafı
  GRID'den gelmez; takımlar toplanan maçlardan, logoları serilerden gelir.

## 2. Tasarım yönü — sade, veri odaklı koyu tema

Neon/mesh yüzey bırakıldı: ışıma (glow), gradyan yazı, animasyonlu mesh
katmanı ve yanıp sönen göstergeler yok. Zemin nötr koyu `#08080A`, kartlar
`rgba(255,255,255,0.024)` ve hairline `white/8` çerçeve; hiyerarşiyi tipografi,
boşluk ve çizgiler taşır. Sayfadaki tek vurgu rengi `accent` `#FF2D55` ve
yalnız canlı durum, birincil aksiyon ve seçili sekme için kullanılır.
İmza öğe seri skoru: `clamp(3.5rem, 8vw, 7rem)` boyunda beyaz, tabular
rakamlar. Tipografi tek aile: Inter Variable (yerel
`src/fonts/InterVariable.woff2`), display ve gövde aynı font.

Her bölüm başlığının altında tek satırlık `purpose` açıklaması vardır (ne işe
yaradığı); metrik kısaltmaları (ACS, K/D, Pick, Win, Atk, rating) `title` ile
açıklanır. Token'lar `tailwind.config.ts` içinde `void`, `accent`, `win`,
`loss` anahtarlarıyla tanımlıdır; `globals.css` düz yüzeyleri ve kartları
üretir.

## 3. Teknoloji

| Katman | Teknoloji |
| --- | --- |
| Frontend | Next.js 15 (App Router, Server Components) + Tailwind CSS 3 |
| Veri katmanı | Adaptör/toplayıcı servisi (`src/services/aggregator`), TypeScript |
| API | Next.js Route Handlers (Node runtime) — `GET /api/esports` |
| Önbellek | Next.js ISR + Data Cache (`revalidate`); harici kurulum gerekmez |
| Veritabanı | PostgreSQL + Prisma (opsiyonel, şu an ana sayfa için gerekmez) |
| Redis | Opsiyonel (canlı skor / ileride yatay önbellek) |

## 4. Kurulum

```bash
npm install
cp .env.example .env          # macOS / Linux / Git Bash
npm run dev                   # http://localhost:3000
```

PowerShell kullanıyorsanız `cp` yerine `Copy-Item .env.example .env` çalıştırın.

Veritabanını da kullanmak isterseniz:

```bash
npx prisma generate
npx prisma db push
```

Diğer komutlar:

```bash
npm run typecheck   # tsc --noEmit
npm run build       # üretim derlemesi (Vercel ile aynı komut)
npm run db:studio   # Prisma Studio
```

## 5. Ortam değişkenleri

| Değişken | Zorunlu | Açıklama |
| --- | --- | --- |
| `LIQUIPEDIA_USER_AGENT` | Önerilir | Liquipedia API şartlarının istediği tanıtıcı; iletişim bilgisi içermeli |
| `ESPORTS_OFFICIAL_API_URL` | Hayır | Tanımlanırsa resmî API adaptörü devreye girer |
| `ESPORTS_OFFICIAL_API_KEY` | Hayır | Resmî API taşıyıcı anahtarı (`Authorization: Bearer …`) |
| `GRID_API_KEY` | Hayır | GRID Central Data anahtarı (`x-api-key`); tanımlıysa GRID adaptörü devreye girer |
| `GRID_API_URL` | Hayır | GRID uç noktası; varsayılan Open Access `https://api-op.grid.gg/central-data/graphql`, ticari anahtarda `https://api.grid.gg/central-data/graphql` |
| `YOUTUBE_API_KEY` | Hayır | Tanımlıysa maç tekrarı/klip videoları resmî YouTube Data API v3 ile aranır; yoksa herkese açık arama sayfası okunur |
| `DATABASE_URL` | Hayır | Prisma/PostgreSQL bağlantısı |
| `REDIS_URL` | Hayır | Canlı skor önbelleği için ayrılmış |
| `RIOT_API_KEY`, `HENRIKDEV_API_KEY` | Hayır | Kendi ingest hattımız için ayrılmış |

Ana sayfa için **hiçbir anahtar zorunlu değildir**; vlr.gg ve Liquipedia
anahtarsız çalışır. `GRID_API_KEY` tanımlıysa GRID de aynı veri setine katılır
(anahtar yoksa adaptör "Kapalı" olarak görünür ve site çalışmaya devam eder). Görseller için de `.env` gerekmez (bkz. bölüm 7).

## 6. Dosya haritası

```
src/types/esports.ts                  # Birleşik şema + adaptör sözleşmesi
src/services/aggregator/index.ts      # fetchAggregatedEsportsData() — orkestrasyon
src/services/aggregator/http.ts       # zaman aşımı, çerezli yönlendirme, Next cache
src/services/aggregator/normalize.ts  # HTML/metin/tarih/slug normalizasyonu
src/services/aggregator/dedupe.ts     # tekilleştirme, turnuva + takım + ajan meta üretimi
src/services/aggregator/player-photos.ts # oyuncu profil fotoğrafları (Liquipedia API)
src/services/aggregator/series-detail.ts  # GRID raunt kırılımı + ACE/clutch anları
src/services/highlights.ts            # YouTube maç tekrarı/klip araması (anahtarsız da çalışır)
src/services/aggregator/adapters/vlr.ts          # SourceAAdapter
src/services/aggregator/adapters/liquipedia.ts   # SourceBAdapter
src/services/aggregator/adapters/grid.ts         # SourceCAdapter (GRID GraphQL)
src/services/aggregator/adapters/official-api.ts # OfficialApiAdapter (şablon)
src/app/page.tsx                      # Ana sayfa (sunucu bileşeni, ISR 120 sn)
src/app/maclar/page.tsx               # Canlı / yaklaşan / tamamlanan bütün maçlar
src/app/turnuvalar/page.tsx           # Turnuvalar (süren / yaklaşan / tamamlanan)
src/app/takimlar/page.tsx             # Takımlar (maçlardan sayılan özetler)
src/app/oyuncular/page.tsx            # Oyuncular (fotoğraf, ajan, rating/ACS/K-D)
src/app/istatistikler/page.tsx        # Ajan meta, rol dağılımı, rating/ACS/K-D liderleri
src/app/ara/page.tsx                  # Arama: oyuncu, takım, turnuva, maç (GET /ara?q=)
src/app/mac/[id]/page.tsx             # Maç detayı: haritalar, raunt anları, K/D, tekrar videoları
src/app/takimlar/[id]/page.tsx        # Takım detayı: form, maçlar, turnuvalar, klipler
src/app/oyuncular/[id]/page.tsx       # Oyuncu detayı: metrikler, ajan havuzu, klipler
src/app/turnuvalar/[id]/page.tsx      # Turnuva detayı: turlara göre maçlar, takımlar
src/app/api/esports/route.ts          # GET /api/esports — birleşik JSON
src/app/api/search/route.ts           # GET /api/search?q= — canlı arama önerileri
src/app/bracket/page.tsx              # Playoff bracket'i (örnek/demo yerleşim)
src/lib/view.ts                       # Birleşik veri → sunum modeli
src/lib/assets.ts                     # public/ altındaki logo/foto/ikon dosyaları
src/lib/metrics.ts                    # Rating, ACS, ADR, KAST, KD, HS%, FKPR (ham sayaçlardan)
src/lib/types.ts                      # Ham istatistik + hesaplanmış metrik tipleri
src/lib/mock-data.ts                  # Yalnız /bracket demo verisi
src/components/*                      # Header, Panel, SearchBox, MatchCard, HighlightReel, Leaderboard, ...
prisma/schema.prisma                  # Turnuva / Takım / Oyuncu / Maç / Harita / İstatistik
public/teams|players|agents           # takım logosu, oyuncu fotoğrafı, ajan ikonu
```

## 7. API

```
GET /api/esports
```

`UnifiedEsportsData` döner: `matches`, `tournaments`, `teams` (maçlardan sayılan
takım özetleri), `players` (profil fotoğrafı adresiyle), `agents` (ikon
adresiyle), `sources` (kaynak sağlığı), `generatedAt`, `stale`,
`mergedMatchCount`.
Yanıt `s-maxage=120, stale-while-revalidate=600` başlıklarıyla önbelleklenir.

`matches[].id` **kaynaktan bağımsızdır** (`m-<takımA>-<takımB>-<gün>`);
kaynağın kendi kimliği `sourceRefs` içinde taşınır (örn. `sourceRefs.grid` GRID
seri id'sidir). Böylece GRID geçici olarak yanıt vermediğinde aynı maç vlr.gg
kaydıyla aynı kimlikle görünür ve detay bağlantıları kırılmaz; eski `grid-…` /
`vlr-…` bağlantıları da `sourceRefs` üzerinden çözülür.

```
GET /api/search?q=mir
```

Başlıktaki kutu ve `/ara` sayfası için canlı öneriler: `{ query, total,
groups[] }`. Gruplar `player`, `team`, `tournament`, `match`; her grupta en fazla
4 öneri (`label`, `hint`, `href`, `photoUrl`/`logoUrl`). Eşleştirme `/ara` ile
aynıdır (`slugify` anahtarı, aksan/büyük-küçük harf duyarsız).

### Maç detayı: raunt kırılımı ve maç tekrarı

`/mac/[id]` üç şeyi bir araya getirir:

1. **Harita ve oyuncu kırılımı (GRID).** `seriesState` sorgusu `games` ve
   `segments` alanlarını okur: harita adı, raunt skoru, raunt başına oyuncu
   kill/death. Yalnızca GRID kimliği taşıyan maçlarda bulunur; diğer
   kaynaklarda panel "veri yok" notu gösterir, veri uydurulmaz.
2. **Clutch ve önemli anlar.** Gerçek raunt verisinden türetilir; ek anahtar
   gerekmez:
   - **ACE**: bir oyuncunun tek rauntta 5 kill alması,
   - **Clutch**: kazanan takımda dört takım arkadaşı da ölmüşken (her birinin en
     az 1 ölümü var) raundu kapatan oyuncu — yani son ayakta kalan oyuncunun
     çevirdiği raunt,
   - **4K**, **maç puanı kurtarma** (rakip 12'deyken kazanılan raunt),
   **uzatma** (24+ raunt) ve **pistol** (1. ve 13. raunt).
3. **Maç tekrarı / özet videoları (YouTube).** Video kimlikleri uydurulmaz;
   her istekte YouTube araması yapılır. `YOUTUBE_API_KEY` varsa resmî Data API
   v3 (`search` + `videos`), yoksa herkese açık arama sayfasındaki
   `ytInitialData` okunur. İlk video gömülü oynatıcıda (`youtube-nocookie`)
   açılır, kalanlar YouTube'a gider; başlık/süreye göre "Tam maç" veya "Özet"
   etiketi verilir (40 dk üzeri veya başlıkta "full match" geçenler tam maç).
   Arama başarısız olursa yalnızca "YouTube'da ara" bağlantısı gösterilir.

Aynı video bileşeni takım ve oyuncu detaylarında klipler için de kullanılır.

### Detay sayfaları

- `/mac/[id]` — skor şeridi, maç tekrarı, harita kırılımı, raunt anları, oyuncu
  K/D, aralarındaki maçlar ve turnuvadaki diğer maçlar.
- `/takimlar/[id]` — maç/galibiyet oranı, son form (G/M), maç programı,
  turnuvalar ve takım klipleri.
- `/oyuncular/[id]` — rating/ACS/K-D/KAST/ADR/HS%, ajan havuzu, takım bağlantısı
  ve oyuncu klipleri.
- `/turnuvalar/[id]` — turlara göre maç listesi ve turnuvadaki takımlar.

Maç kartları, liderlik tablosu, takım ve turnuva listeleri bu sayfalara
yönlendirir; dış kaynak bağlantıları ayrıca korunur.

## 8. Görseller (logo / fotoğraf)

Takım logoları, oyuncu profil fotoğrafları ve ajan ikonları gerçek
görsellerdir; kodda logo/ikon/fotoğraf çizilmez, üretilmez. Öncelik sırası:
kaynağın verdiği adres → `public/` dosyası → nötr yer tutucu. Görsel eklemek
 için kod değiştirmek gerekmez.

Oyuncu profil fotoğrafları Liquipedia oyuncu sayfasının bilgi kutusundaki
`|image=` alanından (240 px küçük resim) gelir: liderlik tablosunda görünen en
fazla 24 oyuncu için iki MediaWiki isteğiyle toplanır (20 + 25 başlık) ve 6 saat
önbelleklenir. Kaynakta fotoğrafı olmayan oyuncuda (özellikle alt kademe
oyuncularda) harf yer tutucusu görünür — fotoğraf uydurulmaz. Ajan ikonları
vlr.gg'nin statik portreleridir (`/img/vlr/game/agents/<ajan>.png`).

| Klasör | Adlandırma | Nerede görünür |
| --- | --- | --- |
| `public/teams/` | takım etiketi, küçük harf: `sen.png`, `g2.png` | maç kartları, skor şeridi, bracket |
| `public/players/` | oyuncu IGN'i, küçük harf: `zekken.png` | liderlik tablosu — kaynakta fotoğraf yoksa |
| `public/agents/` | ajan adı, küçük harf: `jett.png` | ajan meta, liderlik satırı |

Mevcut dosyalar: 10 takım logosu (Wikimedia Commons/Wikipedia — kulüplerin
kendi logoları) ve 12 ajan portresi (valorant-api.com `displayicon`).
Takım logoları açık zemin için çizildiği (siyah/lacivert markalar) için beyaz
rozet plakası üzerinde gösterilir; canlı veride gelen Liquipedia `lightmode`
logoları da aynı plakada durur. Ajan portreleri şeffaf zeminli olduğu için koyu
yüzeyde doğrudan durur.

Logolar ticari markadır; burada yalnız demo/prototip amacıyla kullanılır,
üretimde kullanım izni/lisans gerekir.

Desteklenen uzantılar: `png`, `webp`, `jpg`, `jpeg`, `svg`, `avif`.
Öneriler: takım logosu 64×64 şeffaf PNG/SVG, oyuncu fotoğrafı 128×128 kare.

## 9. Güvenlik

- Gerçek ortam değişkenlerini yalnızca yerel `.env` dosyasında veya dağıtım
  ortamının gizli değişken yöneticisinde saklayın. `.env*` dosyaları Git dışında
  tutulur; yalnızca sahte/yerel değerler içeren `.env.example` depoya eklenir.
- API anahtarlarını, parolaları veya üretim bağlantı adreslerini kaynak koda,
  commit'lere ya da ekran görüntülerine koymayın. Bir gizli bilgi yanlışlıkla
  paylaşıldıysa derhal iptal edip yenileyin; dosyadan silmek eski commit'lerden
  kaldırmaz.

## 10. Notlar

- `metrics.ts` saf fonksiyonlardan oluşur; DB'ye bağımlı değildir. Canlı
  istatistikler kaynağın hesapladığı değerlerdir (rating/ACS/K/D); ham sayaç
  ingest hattı kurulduğunda `metrics.ts` aynı değerleri üretebilir.
- KAST, raunt bazlı "trade" bilgisi gerektirdiği için `roundsWithKast` alanı
  ingest katmanında doldurulur; metrik servisi yalnızca böler.
- `/bracket` sayfası hâlâ örnek (demo) yerleşim kullanır; ana sayfa onu yalnız
  "Örnek bracket" bağlantısıyla gösterir.
- Bütün gezinme bağlantıları, arama ve detay sayfaları çalışır durumdadır
  ("yakında" yer tutucusu kalmadı). Arama JavaScript gerektirmez: kutu gerçek
  bir `<form action="/ara" method="get">` olduğu için öneriler kapalıyken de
  `/ara?q=<ad>` adresine gider ve adları aksan/büyük-küçük harf farkı
  gözetmeden (`slugify`) eşler. JavaScript açıkken yazarken `/api/search`
  üzerinden gruplu öneriler gelir (ok tuşları + Enter).
- YouTube araması üçüncü taraf bir sayfaya dayanır: sayfa işaretlemesi
  değişirse `src/services/highlights.ts` kırılır, arayüz yalnızca "YouTube'da
  ara" bağlantısına düşer. Üretimde `YOUTUBE_API_KEY` tanımlamak bu bağımlılığı
  kaldırır (kota: arama başına 100 birim).
