/**
 * Maç tekrarı / önemli an videoları — YouTube araması.
 *
 * Video kimlikleri **uydurulmaz**: her istek YouTube'un kendi arama sonucundan
 * gerçek video kimliklerini okur. İki yol var:
 *
 * 1. `YOUTUBE_API_KEY` tanımlıysa resmî YouTube Data API v3 kullanılır
 *    (`search` + `videos` ile süre bilgisi).
 * 2. Anahtar yoksa herkese açık arama sayfası çekilir ve içindeki
 *    `ytInitialData` JSON'undan `videoRenderer` kayıtları okunur.
 *
 * Her iki yol da başarısız olursa boş liste döner; sayfa yalnızca "YouTube'da
 * ara" bağlantısını gösterir. Sonuçlar 30 dakika bellekte tutulur.
 */

import { errorMessage, fetchJson, fetchText } from "./aggregator/http";

const CACHE_SECONDS = 1_800;
const MEMORY_TTL_MS = 30 * 60 * 1000;

const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

export interface HighlightVideo {
  id: string;
  title: string;
  channel?: string;
  durationLabel?: string;
  durationSeconds?: number;
  publishedLabel?: string;
  /** Tam maç / yayın tekrarı mı, yoksa özet/klipler mi. */
  fullMatch: boolean;
}

const memory = new Map<string, { at: number; videos: HighlightVideo[] }>();

/** YouTube arama adresi — anahtar/iframe gerekmez, gerçek arama sonuçları. */
export function youtubeSearchUrl(query: string): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
}

/** Gömülebilir oynatıcı adresi. */
export function youtubeEmbedUrl(id: string): string {
  return `https://www.youtube-nocookie.com/embed/${id}`;
}

/** İzleme adresi. */
export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`;
}

/** Maç için arama sorgusu: takımlar + turnuva + özet/tekrar. */
export function matchHighlightQuery(match: {
  teamA: string;
  teamB: string;
  tournament?: string;
}): string {
  const parts = [match.teamA, "vs", match.teamB];
  if (match.tournament) parts.push(match.tournament);
  return `${parts.join(" ")} Valorant highlights`;
}

/** Tam maç tekrarı araması için ayrı sorgu. */
export function matchFullQuery(match: {
  teamA: string;
  teamB: string;
  tournament?: string;
}): string {
  const parts = [`${match.teamA} vs ${match.teamB}`];
  if (match.tournament) parts.push(match.tournament);
  return `${parts.join(" ")} Valorant full match`;
}

/** Oyuncu/takım klipleri için sorgu. */
export function clipQuery(name: string): string {
  return `${name} Valorant highlights`;
}

/** "1:02:03" / "27:58" → saniye. */
function durationToSeconds(label: string | undefined): number | undefined {
  if (!label) return undefined;
  const parts = label.split(":").map((part) => Number.parseInt(part, 10));
  if (parts.some((part) => !Number.isFinite(part))) return undefined;

  return parts.reduce((total, part) => total * 60 + part, 0);
}

/** ISO 8601 süre ("PT27M58S") → saniye. */
function isoDurationToSeconds(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(value);
  if (!match) return undefined;

  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

function labelFromSeconds(total: number | undefined): string | undefined {
  if (!Number.isFinite(total) || (total ?? 0) <= 0) return undefined;

  const value = total ?? 0;
  const hours = Math.floor(value / 3600);
  const minutes = Math.floor((value % 3600) / 60);
  const seconds = value % 60;

  const pad = (input: number): string => String(input).padStart(2, "0");
  return hours > 0
    ? `${hours}:${pad(minutes)}:${pad(seconds)}`
    : `${minutes}:${pad(seconds)}`;
}

/** Başlık/süreden tam maç tekrarı olup olmadığını çıkarır. */
function looksFullMatch(title: string, seconds: number | undefined): boolean {
  if (/\bfull\s+(match|game|series)\b|\btam\s+maç\b|\bstream\s*(vod)?\b|\blivestream\b/i.test(title)) {
    return true;
  }
  /* Uzun yayınlar (40 dk üzeri) maç tekrarıdır, özet değil. */
  return (seconds ?? 0) >= 2_400;
}

/* -------------------------------------------------------------------------- */
/* YouTube Data API (anahtar varsa)                                           */
/* -------------------------------------------------------------------------- */

interface SearchListResponse {
  items?: {
    id?: { videoId?: string };
    snippet?: { title?: string; channelTitle?: string; publishedAt?: string };
  }[];
}

interface VideoListResponse {
  items?: { id?: string; contentDetails?: { duration?: string } }[];
}

async function searchWithApi(
  key: string,
  query: string,
  limit: number,
): Promise<HighlightVideo[]> {
  const search = await fetchJson<SearchListResponse>(
    `https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=${limit}&q=${encodeURIComponent(
      query,
    )}&key=${encodeURIComponent(key)}`,
    { revalidateSeconds: CACHE_SECONDS, timeoutMs: 8_000 },
  );

  const items = (search.items ?? []).filter((item) => item.id?.videoId);
  if (items.length === 0) return [];

  const ids = items.map((item) => item.id?.videoId ?? "").filter(Boolean);

  let durations = new Map<string, number | undefined>();
  try {
    const details = await fetchJson<VideoListResponse>(
      `https://www.googleapis.com/youtube/v3/videos?part=contentDetails&id=${ids.join(
        ",",
      )}&key=${encodeURIComponent(key)}`,
      { revalidateSeconds: CACHE_SECONDS, timeoutMs: 8_000 },
    );

    durations = new Map(
      (details.items ?? []).map((item) => [
        item.id ?? "",
        isoDurationToSeconds(item.contentDetails?.duration),
      ]),
    );
  } catch {
    /* Süre alınamazsa video yine gösterilir, yalnız etiketi olmaz. */
  }

  return items.map((item) => {
    const id = item.id?.videoId ?? "";
    const seconds = durations.get(id);
    const title = item.snippet?.title ?? "Video";

    return {
      id,
      title,
      channel: item.snippet?.channelTitle,
      durationSeconds: seconds,
      durationLabel: labelFromSeconds(seconds),
      fullMatch: looksFullMatch(title, seconds),
    };
  });
}

/* -------------------------------------------------------------------------- */
/* Herkese açık arama sayfası (anahtar yoksa)                                  */
/* -------------------------------------------------------------------------- */

interface RawVideoRenderer {
  videoId?: string;
  title?: { runs?: { text?: string }[] };
  ownerText?: { runs?: { text?: string }[] };
  lengthText?: { simpleText?: string };
  publishedTimeText?: { simpleText?: string };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function collectVideos(node: unknown, out: RawVideoRenderer[]): void {
  if (Array.isArray(node)) {
    for (const entry of node) collectVideos(entry, out);
    return;
  }
  if (!isRecord(node)) return;

  const renderer = node.videoRenderer;
  if (isRecord(renderer) && typeof renderer.videoId === "string") {
    out.push(renderer as RawVideoRenderer);
  }

  for (const value of Object.values(node)) collectVideos(value, out);
}

/** `ytInitialData` JSON'unu sayfadan çıkarır (parantez eşleştirmesi). */
function extractInitialData(html: string): unknown {
  const marker = html.indexOf("ytInitialData");
  if (marker < 0) return undefined;

  const start = html.indexOf("{", marker);
  if (start < 0) return undefined;

  let depth = 0;
  for (let index = start; index < html.length; index += 1) {
    const char = html[index];
    if (char === "{") depth += 1;
    else if (char === "}") {
      depth -= 1;
      if (depth === 0) {
        try {
          return JSON.parse(html.slice(start, index + 1));
        } catch {
          return undefined;
        }
      }
    }
  }

  return undefined;
}

async function searchWithHtml(
  query: string,
  limit: number,
): Promise<HighlightVideo[]> {
  const html = await fetchText(
    `https://www.youtube.com/results?search_query=${encodeURIComponent(
      query,
    )}&hl=en&gl=US`,
    {
      userAgent: USER_AGENT,
      accept: "text/html,application/xhtml+xml",
      revalidateSeconds: CACHE_SECONDS,
      timeoutMs: 10_000,
    },
  );

  const data = extractInitialData(html);
  if (!data) return [];

  const renderers: RawVideoRenderer[] = [];
  collectVideos(data, renderers);

  const seen = new Set<string>();
  const videos: HighlightVideo[] = [];

  for (const renderer of renderers) {
    const id = renderer.videoId;
    if (!id || seen.has(id)) continue;
    seen.add(id);

    const title = renderer.title?.runs?.map((run) => run.text ?? "").join("").trim();
    if (!title) continue;

    const durationLabel = renderer.lengthText?.simpleText?.trim();
    const seconds = durationToSeconds(durationLabel);

    videos.push({
      id,
      title,
      channel: renderer.ownerText?.runs?.[0]?.text?.trim(),
      durationLabel,
      durationSeconds: seconds,
      publishedLabel: renderer.publishedTimeText?.simpleText?.trim(),
      fullMatch: looksFullMatch(title, seconds),
    });

    if (videos.length >= limit) break;
  }

  return videos;
}

/* -------------------------------------------------------------------------- */
/* Ortak giriş                                                                */
/* -------------------------------------------------------------------------- */

/**
 * Verilen sorgu için gerçek YouTube videolarını döner (en fazla `limit`).
 * Hiçbir koşulda fırlatmaz; bulunamazsa boş dizi.
 */
export async function searchHighlightVideos(
  query: string,
  limit = 6,
): Promise<HighlightVideo[]> {
  const trimmed = query.trim();
  if (!trimmed) return [];

  const cached = memory.get(trimmed);
  if (cached && Date.now() - cached.at < MEMORY_TTL_MS) {
    return cached.videos.slice(0, limit);
  }

  const key = process.env.YOUTUBE_API_KEY?.trim() ?? "";
  let videos: HighlightVideo[] = [];

  try {
    videos = key
      ? await searchWithApi(key, trimmed, limit)
      : await searchWithHtml(trimmed, limit);
  } catch (error) {
    console.warn(`YouTube araması başarısız (${trimmed}): ${errorMessage(error)}`);
    return [];
  }

  memory.set(trimmed, { at: Date.now(), videos });
  return videos.slice(0, limit);
}
