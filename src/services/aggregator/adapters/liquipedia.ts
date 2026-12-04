/**
 * SourceBAdapter — Liquipedia (topluluk wiki veri sağlayıcısı).
 *
 * MediaWiki `action=parse` uç noktası anahtar istemez; `Liquipedia:Matches`
 * sayfasındaki maç şeridi (match ticker) yaklaşan ve tamamlanan maçları
 * UNIX zaman damgasıyla, takım logolarıyla ve turnuva adıyla verir.
 *
 * Kurallar (Liquipedia API kullanım şartları):
 * - Tanıtıcı (User-Agent) iletişim bilgisi içermeli → `LIQUIPEDIA_USER_AGENT`.
 * - Parse istekleri arasında en az 2 saniye olmalı → önbellek 900 sn.
 */

import type {
  MatchStatus,
  SeriesFormat,
  SourceAdapter,
  SourcePayload,
  UnifiedMatch,
  UnifiedTeam,
} from "@/types/esports";
import { fetchJson } from "../http";
import {
  cleanText,
  parseNumber,
  parseSeriesFormat,
  toTeam,
} from "../normalize";

const API = "https://liquipedia.net/valorant/api.php";
const PAGE = "Liquipedia:Matches";

/** Önbellek ömrü: kaynak yükünü düşük tutar (API şartları). */
const REVALIDATE_SECONDS = 900;

const DEFAULT_USER_AGENT =
  "SPIKEggMVP/0.1 (esports stats aggregator; set LIQUIPEDIA_USER_AGENT with contact info)";

/** Liquipedia API şartları tanıtıcı ister; `LIQUIPEDIA_USER_AGENT` ile ezilir. */
export const liquipediaUserAgent = (): string =>
  process.env.LIQUIPEDIA_USER_AGENT?.trim() || DEFAULT_USER_AGENT;

/** Wiki içi göreli adresi mutlak adrese çevirir. */
function absolute(url: string): string {
  if (url.startsWith("//")) return `https:${url}`;
  if (url.startsWith("/")) return `https://liquipedia.net${url}`;
  return url;
}

/**
 * Şeritteki bölümü ayırır. Sayfa iki bölümü `data-match-ticker-type` ile
 * işaretler: "upcoming" ve oynanmış maçlar için "recent".
 */
function sectionHtml(html: string, kind: "upcoming" | "recent"): string {
  const marker = `data-match-ticker-type="${kind}"`;
  const start = html.indexOf(marker);
  if (start < 0) return "";

  if (kind === "upcoming") {
    const end = html.indexOf('data-match-ticker-type="recent"', start);
    return end < 0 ? html.slice(start) : html.slice(start, end);
  }

  return html.slice(start);
}

function parseTickerTeam(chunk: string): UnifiedTeam | undefined {
  const link = /<a href="\/valorant\/([^"#]+)" title="([^"]*)"/.exec(chunk);
  const fallbackName = (link?.[1] ?? "").replace(/_/g, " ");
  const name = cleanText(link?.[2] ?? "") || fallbackName;
  if (!name) return undefined;

  const tag = /class="team-shortname">([^<]*)</.exec(chunk)?.[1];

  /* Logo yalnızca bu takımın kendi bloğunda aranır; blok takım adı öğesinde
     biter. Aksi halde logosu olmayan bir takımın regex'i sıradaki takımın
     görselini yakalar ve iki takım aynı logoyla görünür. Bazı takımlar tek
     `allmode` görseli kullanır (class yalnız `team-template-image-icon`), bu
     yüzden tema sınıfı zorunlu tutulmaz. */
  const ownBlock = chunk.split('class="name team-name-dynamic"')[0] ?? chunk;
  const logo =
    /<span class="team-template-image-icon[^"]*"[\s\S]*?<img[^>]*src="([^"]+)"/.exec(
      ownBlock,
    )?.[1];

  return toTeam(name, {
    tag,
    logoUrl: logo ? absolute(logo) : undefined,
  });
}

function scoreOf(chunk: string): number {
  const raw =
    /match-ticker-card__opponent-score">([\s\S]*?)</.exec(chunk)?.[1] ?? "";
  return parseNumber(cleanText(raw));
}

interface TournamentInfo {
  id: string;
  name: string;
  stage?: string;
  format?: SeriesFormat;
  logoUrl?: string;
  sourceUrl?: string;
}

function parseTournament(card: string): TournamentInfo | undefined {
  const block = card.split('class="match-ticker-card-tournament">')[1];
  if (!block) return undefined;

  const link =
    /match-ticker-card-tournament-name"><a href="([^"]+)"[^>]*>([^<]*)</.exec(
      block,
    );
  const name = cleanText(link?.[2] ?? "");
  if (!name) return undefined;

  const headerRaw =
    /class="match-ticker-card__header">([\s\S]*?)<\/div>/.exec(card)?.[1] ?? "";
  const stageRaw = cleanText(/<div>([\s\S]*?)<\/div>\s*$/.exec(headerRaw)?.[1] ?? "");
  const format = parseSeriesFormat(stageRaw);
  const stage = stageRaw
    .replace(/\bbo\s*[135]\b/i, "")
    .replace(/[\s\-–·|]+$/, "")
    .replace(/^[\s\-–·|]+/, "")
    .trim();

  /* Turnuva görseli de yalnız turnuva bloğunda aranır (maç bağlantılarına
     taşmaz). `allmode` görselleri tema sınıfı taşımaz; bu yüzden sınıfın
     tamamı değil yalnız `league-icon-small-image` öneki aranır. */
  const ownBlock =
    block.split('class="match-ticker-card-tournament-name"')[0] ?? block;
  const logo =
    /<span class="league-icon-small-image[^"]*"[\s\S]*?<img[^>]*src="([^"]+)"/.exec(
      ownBlock,
    )?.[1];
  const href = link?.[1];

  return {
    id: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""),
    name,
    stage: stage || undefined,
    format,
    logoUrl: logo ? absolute(logo) : undefined,
    sourceUrl: href ? absolute(href) : undefined,
  };
}

function parseCards(
  html: string,
  kind: "upcoming" | "completed",
): UnifiedMatch[] {
  const matches: UnifiedMatch[] = [];
  const now = Date.now();
  const cards = html.split('class="match-ticker-card"').slice(1);

  for (const card of cards) {
    const timestamp = /data-match-timestamp="(\d+)"/.exec(card)?.[1];
    if (!timestamp) continue;

    const startMs = Number(timestamp) * 1000;
    if (!Number.isFinite(startMs)) continue;

    const opponents = card.split('class="match-ticker-card__opponent">').slice(1, 3);
    const home = opponents[0];
    const away = opponents[1];
    if (!home || !away) continue;

    const teamA = parseTickerTeam(home);
    const teamB = parseTickerTeam(away);
    if (!teamA || !teamB) continue;

    const tournament = parseTournament(card);
    if (!tournament) continue;

    const scoreA = scoreOf(home);
    const scoreB = scoreOf(away);

    const status: MatchStatus =
      kind === "completed"
        ? "COMPLETED"
        : startMs <= now + 5 * 60 * 1000
          ? "LIVE"
          : "UPCOMING";

    const winner =
      status === "COMPLETED" && scoreA !== scoreB
        ? scoreA > scoreB
          ? ("A" as const)
          : ("B" as const)
        : undefined;

    matches.push({
      id: `liquipedia-${tournament.id}-${teamA.id}-${teamB.id}-${startMs}`,
      sourceRefs: {
        liquipedia: `liquipedia-${tournament.id}-${teamA.id}-${teamB.id}-${startMs}`,
      },
      status,
      format: tournament.format,
      scheduledAt: new Date(startMs).toISOString(),
      teamA,
      teamB,
      scoreA,
      scoreB,
      winner,
      tournament: {
        id: tournament.id,
        name: tournament.name,
        stage: tournament.stage,
        logoUrl: tournament.logoUrl,
        sourceUrl: tournament.sourceUrl,
      },
      sources: ["liquipedia"],
      sourceUrls: tournament.sourceUrl ? [tournament.sourceUrl] : [],
      updatedAt: new Date().toISOString(),
    });
  }

  return matches;
}

async function load(): Promise<SourcePayload> {
  const url = `${API}?action=parse&page=${encodeURIComponent(
    PAGE,
  )}&prop=text&format=json&formatversion=2`;

  const payload = await fetchJson<{ parse?: { text?: string } }>(url, {
    userAgent: liquipediaUserAgent(),
    revalidateSeconds: REVALIDATE_SECONDS,
    timeoutMs: 25_000,
    accept: "application/json",
  });

  const raw = payload.parse?.text ?? "";
  if (!raw) throw new Error("Liquipedia yanıtında sayfa içeriği yok");

  /* MediaWiki, BEM sınıf adlarındaki alt çizgileri `&#95;` olarak kaçırıyor
     (`match-ticker-card&#95;&#95;opponent`); ayrıştırmadan önce geri çevrilir. */
  const html = raw.replace(/&#95;/g, "_").replace(/&#124;/g, "|");

  const matches = [
    ...parseCards(sectionHtml(html, "upcoming"), "upcoming"),
    ...parseCards(sectionHtml(html, "recent"), "completed"),
  ];

  if (matches.length === 0) {
    throw new Error("Liquipedia yanıtında maç kartı bulunamadı");
  }

  return { matches };
}

export const liquipediaAdapter: SourceAdapter = {
  id: "liquipedia",
  name: "Liquipedia",
  homepage: "https://liquipedia.net/valorant/",
  revalidateSeconds: REVALIDATE_SECONDS,
  enabled: () => true,
  load,
};
