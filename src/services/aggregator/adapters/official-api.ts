/**
 * OfficialApiAdapter — resmî API için hazır şablon.
 *
 * Şu an resmî/özel API anahtarı yok; bu adaptör `enabled()` false döner ve
 * toplayıcı onu atlar. Anahtarlar tanımlandığı anda devreye girer; arayüz,
 * tipler ve toplayıcı hiç değişmez.
 *
 * Beklenen yanıt sözleşmesi (kendi API'miz veya resmî sağlayıcı):
 * `GET {ESPORTS_OFFICIAL_API_URL}/matches`
 * başlık: `Authorization: Bearer {ESPORTS_OFFICIAL_API_KEY}`
 *
 * {
 *   "matches": [
 *     {
 *       "id": "1234",
 *       "status": "live" | "upcoming" | "completed",
 *       "format": "bo3",                       // opsiyonel
 *       "startsAt": "2026-12-03T16:00:00.000Z", // ISO, UTC
 *       "scoreA": 1, "scoreB": 0,
 *       "teamA": { "name": "Sentinels", "tag": "SEN", "logoUrl": "https://…" },
 *       "teamB": { "name": "Leviatán",  "tag": "LEV" },
 *       "tournament": { "name": "VCT 2026", "stage": "Playoffs", "logoUrl": "https://…" }
 *     }
 *   ],
 *   "players": [ { "ign": "zekken", "rating": 1.22, "acs": 240, "kd": 1.15 } ]
 * }
 *
 * Yeni alanlar geldiğinde yalnızca `mapOfficialMatch` / `mapOfficialPlayer`
 * güncellenir; arayüz `UnifiedMatch` / `UnifiedPlayerStats` görür.
 */

import type {
  MatchStatus,
  SeriesFormat,
  SourceAdapter,
  SourcePayload,
  UnifiedMatch,
  UnifiedPlayerStats,
} from "@/types/esports";
import { fetchJson } from "../http";
import { slugify, toTeam } from "../normalize";

const REVALIDATE_SECONDS = 60;

interface OfficialTeam {
  name: string;
  tag?: string;
  logoUrl?: string;
  country?: string;
}

interface OfficialMatch {
  id: string;
  status?: "live" | "upcoming" | "completed" | "cancelled";
  format?: "bo1" | "bo3" | "bo5";
  startsAt: string;
  teamA: OfficialTeam;
  teamB: OfficialTeam;
  scoreA?: number;
  scoreB?: number;
  tournament: { name: string; stage?: string; logoUrl?: string };
}

interface OfficialPlayer {
  ign: string;
  team?: OfficialTeam;
  country?: string;
  agent?: string;
  maps?: number;
  rating?: number;
  acs?: number;
  kd?: number;
  kast?: number;
  adr?: number;
  hsPercent?: number;
}

interface OfficialPayload {
  matches?: OfficialMatch[];
  players?: OfficialPlayer[];
}

const STATUS: Record<string, MatchStatus> = {
  live: "LIVE",
  upcoming: "UPCOMING",
  completed: "COMPLETED",
  cancelled: "CANCELLED",
};

const FORMAT: Record<string, SeriesFormat> = {
  bo1: "BO1",
  bo3: "BO3",
  bo5: "BO5",
};

const baseUrl = (): string =>
  process.env.ESPORTS_OFFICIAL_API_URL?.trim().replace(/\/+$/, "") ?? "";

function mapOfficialMatch(entry: OfficialMatch): UnifiedMatch | undefined {
  if (!entry.startsAt || !entry.teamA?.name || !entry.teamB?.name) {
    return undefined;
  }

  const scheduled = new Date(entry.startsAt);
  if (Number.isNaN(scheduled.getTime())) return undefined;

  const scoreA = entry.scoreA ?? 0;
  const scoreB = entry.scoreB ?? 0;
  const status = STATUS[entry.status ?? "upcoming"] ?? "UPCOMING";

  return {
    id: `official-${entry.id}`,
    status,
    format: entry.format ? FORMAT[entry.format] : undefined,
    scheduledAt: scheduled.toISOString(),
    teamA: toTeam(entry.teamA.name, entry.teamA),
    teamB: toTeam(entry.teamB.name, entry.teamB),
    scoreA,
    scoreB,
    winner:
      status === "COMPLETED" && scoreA !== scoreB
        ? scoreA > scoreB
          ? "A"
          : "B"
        : undefined,
    tournament: {
      id: slugify(entry.tournament?.name ?? "turnuva"),
      name: entry.tournament?.name ?? "Turnuva",
      stage: entry.tournament?.stage,
      logoUrl: entry.tournament?.logoUrl,
    },
    sources: ["official"],
    sourceUrls: [baseUrl()],
    updatedAt: new Date().toISOString(),
  };
}

function mapOfficialPlayer(entry: OfficialPlayer): UnifiedPlayerStats | undefined {
  if (!entry.ign) return undefined;

  const agents = entry.agent
    ? [{ name: entry.agent, pickRate: 1 }]
    : [];

  return {
    id: slugify(entry.ign),
    ign: entry.ign,
    country: entry.country,
    team: entry.team ? toTeam(entry.team.name, entry.team) : undefined,
    agent: entry.agent,
    maps: entry.maps,
    rating: entry.rating ?? 0,
    acs: entry.acs ?? 0,
    kd: entry.kd ?? 0,
    kast: entry.kast,
    adr: entry.adr,
    hsPercent: entry.hsPercent,
    agents,
    sources: ["official"],
    sourceUrl: baseUrl(),
  };
}

async function load(): Promise<SourcePayload> {
  const base = baseUrl();
  if (!base) throw new Error("ESPORTS_OFFICIAL_API_URL tanımlı değil");

  const key = process.env.ESPORTS_OFFICIAL_API_KEY?.trim();

  const payload = await fetchJson<OfficialPayload>(`${base}/matches`, {
    userAgent: "SPIKEggMVP/0.1 (official api adapter)",
    revalidateSeconds: REVALIDATE_SECONDS,
    timeoutMs: 10_000,
    accept: "application/json",
    headers: key ? { authorization: `Bearer ${key}` } : undefined,
  });

  const matches = (payload.matches ?? [])
    .map(mapOfficialMatch)
    .filter((match): match is UnifiedMatch => Boolean(match));

  const players = (payload.players ?? [])
    .map(mapOfficialPlayer)
    .filter((player): player is UnifiedPlayerStats => Boolean(player));

  if (matches.length === 0 && players.length === 0) {
    throw new Error("Resmî API boş yanıt verdi");
  }

  return { matches, players };
}

export const officialApiAdapter: SourceAdapter = {
  id: "official",
  name: "Resmî API (şablon)",
  homepage: "https://developer.riotgames.com/",
  revalidateSeconds: REVALIDATE_SECONDS,
  enabled: () => Boolean(baseUrl()),
  load,
};
