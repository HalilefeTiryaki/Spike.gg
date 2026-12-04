/**
 * Oyuncu profil fotoğrafları — Liquipedia MediaWiki API'si.
 *
 * Liderlik tablosundaki oyuncuların gerçek fotoğrafları Liquipedia oyuncu
 * sayfalarının bilgi kutusundaki `image` alanından gelir; kodda fotoğraf
 * çizilmez, üretilmez. İki istek yeter:
 *
 * 1. `action=query&prop=revisions` → oyuncu sayfasının vikimetni; `|image = …`
 *    alanı dosya adını verir. Tek istekte 20 başlık sorulur.
 * 2. `liquipedia.net/commons/api.php?prop=imageinfo&iiurlwidth=240` → dosyanın
 *    240 px küçük resim adresi (`thumburl`). Tek istekte 25 dosya sorulur.
 *
 * Sayfa yoksa veya fotoğraf alanı boşsa oyuncu yer tutucuya düşer. Kaynak
 * yanıt vermezse bu modül boş harita döner; sayfa çökmez.
 */

import { fetchJson } from "./http";
import { liquipediaUserAgent } from "./adapters/liquipedia";

const VALORANT_API = "https://liquipedia.net/valorant/api.php";
const COMMONS_API = "https://liquipedia.net/commons/api.php";

/** Fotoğraflar seyrek değişir; önbellek 6 saat. */
const REVALIDATE_SECONDS = 6 * 60 * 60;
const BATCH_SIZE = 20;
const THUMB_BATCH_SIZE = 25;
const THUMB_WIDTH = 240;
/** Liderlik tablosunda görünen satırlar için üst sınır. */
const MAX_PLAYERS = 24;

interface MediaWikiPage {
  title?: string;
  missing?: string;
  revisions?: { slots?: { main?: { "*"?: string } } }[];
  imageinfo?: { thumburl?: string; url?: string }[];
}

interface MediaWikiResponse {
  query?: {
    normalized?: { from: string; to: string }[];
    pages?: Record<string, MediaWikiPage>;
  };
  error?: { code?: string; info?: string };
}

/**
 * Başlık eşleştirme anahtarı: MediaWiki alt çizgiyi boşluk sayar, bu yüzden
 * iki taraf da aynı biçime getirilir (küçük harf, tek boşluk).
 */
function key(name: string): string {
  return name
    .trim()
    .replace(/_/g, " ")
    .replace(/\s+/g, " ")
    .toLowerCase();
}

function chunk<T>(values: T[], size: number): T[][] {
  const chunks: T[][] = [];

  for (let index = 0; index < values.length; index += size) {
    chunks.push(values.slice(index, index + size));
  }

  return chunks;
}

function apiUrl(base: string, params: Record<string, string>): string {
  return `${base}?${new URLSearchParams({ format: "json", ...params }).toString()}`;
}

/**
 * Bilgi kutusundaki fotoğraf dosyasını okur: `|image = Dosya.jpg`.
 * Değer `[[File:…]]` ya da `<br>` ile birden fazla dosya içerebilir; ilki alınır.
 */
function imageField(wikitext: string): string | undefined {
  const match = /\|\s*image\s*=\s*([^\n|]+)/.exec(wikitext);
  const raw = match?.[1]?.trim();
  if (!raw) return undefined;

  const file = raw
    .replace(/^\[\[\s*(?:File|Image)\s*:/i, "")
    .replace(/\]\]$/, "")
    .split(/<br\s*\/?>/i)[0]
    ?.trim();

  return file || undefined;
}

/** Oyuncu sayfalarının vikimetninden fotoğraf dosya adlarını toplar. */
async function lookupFiles(igns: string[]): Promise<Map<string, string>> {
  const files = new Map<string, string>();

  for (const batch of chunk(igns, BATCH_SIZE)) {
    const payload = await fetchJson<MediaWikiResponse>(
      apiUrl(VALORANT_API, {
        action: "query",
        prop: "revisions",
        rvprop: "content",
        rvslots: "main",
        titles: batch.join("|"),
      }),
      {
        userAgent: liquipediaUserAgent(),
        accept: "application/json",
        revalidateSeconds: REVALIDATE_SECONDS,
        timeoutMs: 12_000,
      },
    );

    for (const page of Object.values(payload.query?.pages ?? {})) {
      const title = page.title ?? "";
      const wikitext = page.revisions?.[0]?.slots?.main?.["*"] ?? "";
      const file = imageField(wikitext);
      if (title && file) files.set(key(title), file);
    }
  }

  return files;
}

/** Dosya adlarının küçük resim adreslerini toplar (`thumburl`). */
async function lookupThumbnails(
  files: string[],
): Promise<Map<string, string>> {
  const thumbnails = new Map<string, string>();

  for (const batch of chunk(files, THUMB_BATCH_SIZE)) {
    const payload = await fetchJson<MediaWikiResponse>(
      apiUrl(COMMONS_API, {
        action: "query",
        prop: "imageinfo",
        iiprop: "url",
        iiurlwidth: String(THUMB_WIDTH),
        titles: batch.map((file) => `File:${file}`).join("|"),
      }),
      {
        userAgent: liquipediaUserAgent(),
        accept: "application/json",
        revalidateSeconds: REVALIDATE_SECONDS,
        timeoutMs: 12_000,
      },
    );

    for (const page of Object.values(payload.query?.pages ?? {})) {
      const info = page.imageinfo?.[0];
      const thumb = info?.thumburl ?? info?.url;
      const title = (page.title ?? "").replace(/^File:/i, "");
      if (title && thumb) thumbnails.set(key(title), thumb);
    }
  }

  return thumbnails;
}

/**
 * IGN → profil fotoğrafı adresi. Eşleşmeyen oyuncu haritada yer almaz;
 * bu durumda arayüz `public/players/<IGN>.png` dosyasına, o da yoksa nötr
 * harf yer tutucusuna düşer.
 */
export async function resolvePlayerPhotos(
  igns: string[],
): Promise<Map<string, string>> {
  const photos = new Map<string, string>();
  const names = [...new Set(igns.map((ign) => ign.trim()).filter(Boolean))].slice(
    0,
    MAX_PLAYERS,
  );

  if (names.length === 0) return photos;

  try {
    const files = await lookupFiles(names);
    if (files.size === 0) return photos;

    const thumbnails = await lookupThumbnails([
      ...new Set(files.values()),
    ]);

    for (const [name, file] of files) {
      const thumb = thumbnails.get(key(file));
      if (thumb) photos.set(name, thumb);
    }
  } catch {
    /* Fotoğraf kaynağı yanıt vermezse tablo yer tutucuyla çalışmaya devam eder. */
  }

  return photos;
}
