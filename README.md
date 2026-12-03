# SPIKE.gg — Espor İstatistik Platformu (MVP)

Rekabetçi oyunlar (Valorant) için canlı maç skorları, turnuva takvimleri, oyuncu
istatistikleri ve harita/ajan meta analizi sunan bir platformun başlangıç sürümü.

> **Proje durumu:** Bu depo yalnızca başlangıç/MVP prototipidir; üretime hazır
> değildir. Ana sayfadaki veriler şu an örnek (mock) veridir; canlı API, Redis
> önbelleği ve veritabanı entegrasyonları henüz tamamlanmamıştır.

## Tasarım yönü — sade, veri odaklı koyu tema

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

## Teknoloji

| Katman    | Teknoloji                        |
| --------- | -------------------------------- |
| Frontend  | Next.js 15 (App Router) + Tailwind CSS 3 |
| Backend   | Next.js Route Handlers (Node runtime), TypeScript |
| Veritabanı| PostgreSQL + Prisma ORM          |
| Cache     | Redis (canlı skor, liderlik tablosu) |

## Kurulum

```bash
npm install
cp .env.example .env          # macOS / Linux / Git Bash
npx prisma generate
npx prisma db push            # şemayı boş bir Postgres'e uygular
npm run dev                   # http://localhost:3000
```

PowerShell kullanıyorsanız `cp` yerine `Copy-Item .env.example .env` çalıştırın.

Diğer komutlar:

```bash
npm run typecheck   # tsc --noEmit
npm run build       # üretim derlemesi
npm run db:studio   # Prisma Studio
```

## Dosya haritası

```
prisma/schema.prisma        # Turnuva / Takım / Oyuncu / Maç / Harita / İstatistik
src/lib/types.ts            # Ham istatistik + hesaplanmış metrik tipleri
src/lib/metrics.ts          # Rating, ACS, ADR, KAST, KD, HS%, FKPR
src/lib/mock-data.ts        # Gerçekçi mock veri (takım, maç, liderlik, meta)
src/app/page.tsx            # Ana sayfa (3 sütunlu RIB.gg düzeni)
src/app/bracket/page.tsx     # Playoff bracket'i (üst/alt bracket, büyük final)
src/components/*            # Header, MatchCard, Leaderboard, MetaLists, Bracket, ...
src/lib/assets.ts            # public/ altındaki logo/foto/ikon dosyalarını çözer
src/components/Badges.tsx     # TeamBadge, PlayerAvatar, AgentBadge (gerçek görsel ya da nötr yer tutucu)
public/teams|players|agents  # takım logosu, oyuncu fotoğrafı, ajan ikonu
```

## Görseller (logo / fotoğraf)

Takım logoları ve ajan ikonları gerçek görsellerdir; kodda logo/ikon
çizilmez. Sunucu dosyanın varlığını kontrol eder: varsa görseli basar, yoksa
nötr bir yer tutucuya döner. Görsel eklemek için kod değiştirmek gerekmez.

| Klasör | Adlandırma | Nerede görünür |
| --- | --- | --- |
| `public/teams/` | takım etiketi, küçük harf: `sen.png`, `g2.png` | maç kartları, skor şeridi, bracket |
| `public/players/` | oyuncu IGN'i, küçük harf: `zekken.png` | liderlik tablosu |
| `public/agents/` | ajan adı, küçük harf: `jett.png` | ajan meta, liderlik satırı |

Mevcut dosyalar: 10 takım logosu (Wikimedia Commons/Wikipedia — kulüplerin
kendi logoları) ve 12 ajan portresi (valorant-api.com `displayicon`).
Takım logoları açık zemin için çizildiği (siyah/lacivert markalar) için beyaz
rozet plakası üzerinde gösterilir; ajan portreleri şeffaf zeminli olduğu için
koyu yüzeyde doğrudan durur.

Logolar ticari markadır; burada yalnız demo/prototip amacıyla kullanılır,
üretimde kullanım izni/lisans gerekir.

Desteklenen uzantılar: `png`, `webp`, `jpg`, `jpeg`, `svg`, `avif`.
Öneriler: takım logosu 64×64 şeffaf PNG/SVG, oyuncu fotoğrafı 128×128 kare.
`next dev` dosyayı anında gösterir; `next build` ile üretilen sürümde
görsel ekledikten sonra yeniden build gerekir (sayfalar statik prerender edilir).

## Güvenlik

- Gerçek ortam değişkenlerini yalnızca yerel `.env` dosyasında veya dağıtım
  ortamının gizli değişken yöneticisinde saklayın. `.env*` dosyaları Git dışında
  tutulur; yalnızca sahte/yerel değerler içeren `.env.example` depoya eklenir.
- API anahtarlarını, parolaları veya üretim bağlantı adreslerini kaynak koda,
  commit'lere ya da ekran görüntülerine koymayın. Bir gizli bilgi yanlışlıkla
  paylaşıldıysa derhal iptal edip yenileyin; dosyadan silmek eski commit'lerden
  kaldırmaz.

## Notlar

- `metrics.ts` saf fonksiyonlardan oluşur; DB'ye bağımlı değildir, sunucuda ve
  istemcide aynı sonucu verir. `PlayerMatchStat.acs/kast/adr/rating` alanları
  yalnızca okuma hızı için cache'lenmiş kopyalardır, kaynak ham sayaçlardır.
- KAST, raunt bazlı "trade" bilgisi gerektirdiği için `roundsWithKast` alanı
  ingest katmanında doldurulur; metrik servisi yalnızca böler.
- Ana sayfa şu an mock veriyle çalışır. API entegrasyonu bir sonraki adımdır
  (bkz. `README` altındaki "Sonraki adımlar" bölümünü proje notlarında tutun).
