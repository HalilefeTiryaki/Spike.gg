/**
 * SourceAAdapter — vlr.gg (topluluk veri sağlayıcısı).
 *
 * API anahtarı yok; sayfalar herkese açık HTML olarak sunulur:
 * - `/matches`          → canlı + yaklaşan maç programı
 * - `/matches/results`  → oynanmış maç sonuçları
 * - `/stats`            → dönem bazlı oyuncu istatistikleri (rating, ACS, K/D …)
 *
 * Not: Sayfa işaretlemesi değişirse kırılganlık burada kalır — arayüz ve tipler
 * etkilenmez. Sayfalar `http.ts` üzerinden önbellekli ve zaman aşımlı çekilir.
 */

import type {
  MatchStatus,
  SourceAdapter,
  SourcePayload,
  UnifiedMatch,
  UnifiedPlayerStats,
} from "@/types/esports";
import { errorMessage, fetchText } from "../http";
import {
  VLR_CLOCK_OFFSET_MINUTES,
  agentDisplayName,
  cleanText,
  isoFromClock,
  parseNumber,
  parsePercent,
  parseVlrClock,
  parseVlrDate,
  roleOf,
  slugify,
  toTeam,
} from "../normalize";

const BASE = "https://www.vlr.gg";

/** vlr.gg tarayıcı dışı istekleri engellemesin diye normal tarayıcı kimliği. */
const USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36";

const REVALIDATE_SECONDS = 120;

/** Tarih başlığı: `<div class="wf-label mod-large">Thu, December 3, 2026 …` */
const SECTION_MARKER = '<div class="wf-label mod-large">';

/** Maç bağlantısı: `<a href="/795817/slug" class="wf-module-item match-item …">` */
const ITEM_ANCHOR = /<a href="\/(\d+)\/([^"/]+)" class="wf-module-item match-item[^"]*">/;

/** Göreli kaynak yollarını mutlak adrese çevirir. */
function absolute(url: string): string {
  if (url.startsWith("//")) return `https:${url}`;
  if (url.startsWith("/")) return `${BASE}${url}`;
  return url;
}

/** Ajan ikonu vlr.gg'nin kendi statik görselidir (kodda çizilmez). */
function agentIconUrl(slug: string): string | undefined {
  return /^[a-z0-9_-]+$/.test(slug)
    ? `${BASE}/img/vlr/game/agents/${slug}.png`
    : undefined;
}

/** `data-col="rating"` sütununun metni. */
function column(row: string, key: string): string {
  const pattern = new RegExp(`data-col="${key}"[^>]*>([\\s\\S]*?)</td>`);
  const match = pattern.exec(row);
  return match?.[1] ? cleanText(match[1]) : "";
}

interface EventInfo {
  tournament: string;
  stage?: string;
  icon?: string;
}

/** Maç kartındaki turnuva adı, turu ve turnuva görselini çıkarır. */
function parseEvent(body: string): EventInfo {
  const marker = body.indexOf('class="match-item-event text-of"');
  if (marker < 0) return { tournament: "" };

  const openTag = body.lastIndexOf("<div", marker);
  const region = body.slice(openTag < 0 ? marker : openTag);

  const stageMatch = /<div class="match-item-event-series[^"]*">([\s\S]*?)<\/div>/.exec(
    region,
  );
  const stage = stageMatch ? cleanText(stageMatch[1] ?? "") || undefined : undefined;

  const withoutStage = region.replace(
    /<div class="match-item-event-series[^"]*">[\s\S]*?<\/div>/,
    " ",
  );

  /* Turnuva adı, ikon kutusunun açılış etiketinden hemen önce biter; etiketin
     ortadan kesilmemesi için son `<div` konumundan bölünür. */
  const iconIndex = withoutStage.indexOf("match-item-icon");
  const cutAt =
    iconIndex >= 0 ? withoutStage.lastIndexOf("<div", iconIndex) : -1;
  const beforeIcon = cutAt > 0 ? withoutStage.slice(0, cutAt) : withoutStage;
  const tournament = cleanText(beforeIcon).replace(/^[\s\-–·|]+|[\s\-–·|]+$/g, "");

  const iconMatch = /match-item-icon[\s\S]*?<img[^>]*src="([^"]+)"/.exec(region);

  return {
    tournament,
    stage,
    icon: iconMatch?.[1] ? absolute(iconMatch[1]) : undefined,
  };
}

function parseMatch(
  matchId: string,
  slug: string,
  body: string,
  date: { year: number; month: number; day: number },
  fallbackStatus: "UPCOMING" | "COMPLETED",
): UnifiedMatch | undefined {
  /* Takım blokları `<div class="match-item-vs-team ">` ile başlar; kazanan
     tarafta isimden önce bir `<i>` ikonu girebildiği için isim bloğun
     içinden okunur (ilk `text-of`). */
  const teamChunks = body
    .split(/<div class="match-item-vs-team[" ]/)
    .slice(1, 3);
  const teamAChunk = teamChunks[0];
  const teamBChunk = teamChunks[1];
  if (!teamAChunk || !teamBChunk) return undefined;

  const nameA = cleanText(
    /<div class="text-of">([\s\S]*?)<\/div>/.exec(teamAChunk)?.[1] ?? "",
  );
  const nameB = cleanText(
    /<div class="text-of">([\s\S]*?)<\/div>/.exec(teamBChunk)?.[1] ?? "",
  );
  if (!nameA || !nameB) return undefined;

  const clockText = /match-item-time">([\s\S]*?)<\/div>/.exec(body)?.[1] ?? "";
  const clock = parseVlrClock(cleanText(clockText)) ?? { hour: 0, minute: 0 };
  const scheduledAt = isoFromClock(date, clock, VLR_CLOCK_OFFSET_MINUTES);

  const scoreOf = (chunk: string): number => {
    const raw = cleanText(
      /<div class="match-item-vs-team-score[^"]*"[^>]*>([\s\S]*?)<\/div>/.exec(
        chunk,
      )?.[1] ?? "",
    );
    return /^\d+$/.test(raw) ? Number(raw) : 0;
  };

  const live = /ml mod-live|>\s*LIVE\s*</.test(body);

  /* vlr.gg skor hücrelerine oynanmamış maçlarda da `mod-dash` sınıfını
     koyuyor; bu yüzden skor yalnızca canlı/tamamlanmış maçlarda okunur. */
  const status: MatchStatus = live ? "LIVE" : fallbackStatus;
  const played = live || fallbackStatus === "COMPLETED";

  const scoreA = played ? scoreOf(teamAChunk) : 0;
  const scoreB = played ? scoreOf(teamBChunk) : 0;

  const event = parseEvent(body);
  if (!event.tournament) return undefined;

  const format =
    status === "COMPLETED" && scoreA + scoreB > 0
      ? Math.max(scoreA, scoreB) >= 3
        ? ("BO5" as const)
        : ("BO3" as const)
      : undefined;

  const winner =
    status === "COMPLETED" && scoreA !== scoreB
      ? scoreA > scoreB
        ? ("A" as const)
        : ("B" as const)
      : undefined;

  return {
    id: `vlr-${matchId}`,
    sourceRefs: { vlr: matchId },
    status,
    format,
    scheduledAt,
    teamA: toTeam(nameA),
    teamB: toTeam(nameB),
    scoreA,
    scoreB,
    winner,
    tournament: {
      id: slugify(event.tournament),
      name: event.tournament,
      stage: event.stage,
      logoUrl: event.icon,
    },
    sources: ["vlr"],
    sourceUrls: [`${BASE}/${matchId}/${slug}`],
    updatedAt: new Date().toISOString(),
  };
}

function parseSchedule(
  html: string,
  fallbackStatus: "UPCOMING" | "COMPLETED",
): UnifiedMatch[] {
  const matches: UnifiedMatch[] = [];
  const sections = html.split(SECTION_MARKER).slice(1);

  for (const section of sections) {
    const date = parseVlrDate(cleanText(section.slice(0, 240)));
    if (!date) continue;

    const segments = section.split(ITEM_ANCHOR);

    for (let index = 1; index + 2 < segments.length; index += 3) {
      const matchId = segments[index];
      const slug = segments[index + 1];
      const body = segments[index + 2];
      if (!matchId || !slug || !body) continue;

      const match = parseMatch(matchId, slug, body, date, fallbackStatus);
      if (match) matches.push(match);
    }
  }

  return matches;
}

function parseStats(html: string): UnifiedPlayerStats[] {
  const players: UnifiedPlayerStats[] = [];
  const rows = html.split("<tr>").slice(1);

  for (const row of rows) {
    const link = /href="\/player\/(\d+)\/([^"]+)"/.exec(row);
    const nameHtml = /class="st-pl-name text-of">([\s\S]*?)<\/div>/.exec(row)?.[1];
    if (!link || !nameHtml) continue;

    const ign = cleanText(nameHtml);
    if (!ign) continue;

    const rating = parseNumber(column(row, "rating"));
    const acs = parseNumber(column(row, "acs"));
    if (!(rating > 0) || !(acs > 0)) continue;

    const agents = [
      ...row.matchAll(
        /<img src="\/img\/vlr\/game\/agents\/([a-z0-9_-]+)\.png"[^>]*>[\s\S]*?class="st-agent-n">([^<]*)</g,
      ),
    ]
      .map((entry) => ({
        name: agentDisplayName(entry[1] ?? ""),
        pickRate: parsePercent(entry[2]),
        iconUrl: agentIconUrl(entry[1] ?? ""),
      }))
      .filter((agent) => agent.name && agent.pickRate > 0)
      .sort((a, b) => b.pickRate - a.pickRate);

    const top = agents[0];
    const country = cleanText(
      /class="st-pl-country">([\s\S]*?)<\/div>/.exec(row)?.[1] ?? "",
    );

    players.push({
      id: slugify(ign),
      ign,
      country: country || undefined,
      agent: top?.name,
      role: roleOf(top?.name),
      maps: parseNumber(column(row, "maps")),
      rounds: parseNumber(column(row, "rnd")),
      rating,
      acs,
      kd: parseNumber(column(row, "kd")),
      kast: parsePercent(column(row, "kast")),
      adr: parseNumber(column(row, "adr")),
      hsPercent: parsePercent(column(row, "hsp")),
      agents,
      sources: ["vlr"],
      sourceUrl: `${BASE}/player/${link[1]}/${link[2]}`,
    });
  }

  return players;
}

async function load(): Promise<SourcePayload> {
  const warnings: string[] = [];

  const [schedule, results, stats] = await Promise.allSettled([
    fetchText(`${BASE}/matches`, {
      userAgent: USER_AGENT,
      revalidateSeconds: REVALIDATE_SECONDS,
    }),
    fetchText(`${BASE}/matches/results`, {
      userAgent: USER_AGENT,
      revalidateSeconds: REVALIDATE_SECONDS,
    }),
    fetchText(`${BASE}/stats`, {
      userAgent: USER_AGENT,
      revalidateSeconds: REVALIDATE_SECONDS,
    }),
  ]);

  const matches: UnifiedMatch[] = [];

  if (schedule.status === "fulfilled") {
    matches.push(...parseSchedule(schedule.value, "UPCOMING"));
  } else {
    warnings.push(`program alınamadı: ${errorMessage(schedule.reason)}`);
  }

  if (results.status === "fulfilled") {
    matches.push(...parseSchedule(results.value, "COMPLETED"));
  } else {
    warnings.push(`sonuçlar alınamadı: ${errorMessage(results.reason)}`);
  }

  const players =
    stats.status === "fulfilled" ? parseStats(stats.value) : [];

  if (stats.status === "rejected") {
    warnings.push(`oyuncu istatistikleri alınamadı: ${errorMessage(stats.reason)}`);
  }

  if (matches.length === 0 && players.length === 0) {
    throw new Error(warnings.join(" · ") || "vlr.gg kullanılabilir veri döndürmedi");
  }

  return { matches, players, warnings };
}

export const vlrAdapter: SourceAdapter = {
  id: "vlr",
  name: "vlr.gg",
  homepage: BASE,
  revalidateSeconds: REVALIDATE_SECONDS,
  enabled: () => true,
  load,
};
