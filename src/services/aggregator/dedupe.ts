/**
 * Veri tekilleştirme (deduplication) ve birleştirme.
 *
 * İki kaynak aynı maçı verdiğinde:
 * - takım kimlikleri (isim slug'ı) eşleşmeli,
 * - başlama zamanları 36 saatten fazla ayrılmamalı (saat dilimi / yuvarlama
 *   farkları ve gece yarısını aşan maçlar için tolerans).
 *
 * Aynı kümedeki kayıtlar tek maça indirilir: kaynak kimlikleri birleştirilir,
 * daha kesin zaman (resmî API > GRID > Liquipedia > vlr.gg) ve skor tercih edilir.
 */

import type {
  EsportsSourceId,
  MatchStatus,
  UnifiedAgentPick,
  UnifiedMatch,
  UnifiedPlayerStats,
  UnifiedTeamSummary,
  UnifiedTournament,
} from "@/types/esports";
import { dayKey, roleOf, slugify, unique } from "./normalize";

const SOURCE_RANK: Record<EsportsSourceId, number> = {
  official: 4,
  grid: 3,
  liquipedia: 2,
  vlr: 1,
};

const SAME_MATCH_WINDOW_MS = 36 * 60 * 60 * 1000;

const STATUS_ORDER: Record<MatchStatus, number> = {
  LIVE: 0,
  UPCOMING: 1,
  COMPLETED: 2,
  CANCELLED: 3,
};

/** Kaynak kümesinin en yüksek güvenilirlik derecesi. */
const rank = (sources: EsportsSourceId[]): number =>
  sources.reduce((best, source) => Math.max(best, SOURCE_RANK[source] ?? 0), 0);

const startOf = (match: UnifiedMatch): number => {
  const value = Date.parse(match.scheduledAt);
  return Number.isNaN(value) ? 0 : value;
};

/** İki takımın sırasız kimliği — aynı eşleşmeyi tanımak için. */
const pairKey = (match: UnifiedMatch): string =>
  [match.teamA.id, match.teamB.id].sort().join("|");

/**
 * Kaynaktan bağımsız maç kimliği: iki takımın slug'ı + İstanbul günü.
 *
 * GRID, vlr.gg ve Liquipedia aynı maç için farklı kimlik üretir; kaynak
 * geçici olarak yanıt vermediğinde maç diğer kaynağın kimliğiyle görünür ve
 * detay bağlantısı ("Bu maç bulunamadı") kırılırdı. Eşleşme günü yeterli
 * ayrımı sağlar (aynı iki takım aynı gün iki kez oynarsa zaten tek maç olarak
 * birleştirilir).
 */
function canonicalId(match: UnifiedMatch): string {
  const day = dayKey(match.scheduledAt).replace(/-/g, "");
  const pair = [match.teamA.id, match.teamB.id].sort().join("-");
  return `m-${pair}-${day || "tarih-yok"}`;
}

/* -------------------------------------------------------------------------- */
/* Maçlar                                                                     */
/* -------------------------------------------------------------------------- */

function mergeCluster(cluster: UnifiedMatch[]): UnifiedMatch {
  const ranked = [...cluster].sort((a, b) => rank(b.sources) - rank(a.sources));
  const primary = ranked[0];
  if (!primary) throw new Error("mergeCluster: boş küme");

  const sources = unique(ranked.flatMap((match) => match.sources));
  const sourceUrls = unique(ranked.flatMap((match) => match.sourceUrls));

  const live = ranked.some((match) => match.status === "LIVE");
  const completed = ranked.some((match) => match.status === "COMPLETED");
  const cancelled = ranked.some((match) => match.status === "CANCELLED");
  const status: MatchStatus = live
    ? "LIVE"
    : completed
      ? "COMPLETED"
      : cancelled
        ? "CANCELLED"
        : "UPCOMING";

  const scored = ranked.find((match) => match.scoreA + match.scoreB > 0) ?? primary;
  const format = ranked.find((match) => match.format)?.format;
  const detail = ranked.find((match) => match.detail)?.detail;
  const withLogo = ranked.find((match) => match.tournament.logoUrl) ?? primary;
  const withTournamentUrl =
    ranked.find((match) => match.tournament.sourceUrl) ?? primary;

  const updatedAt =
    ranked
      .map((match) => match.updatedAt)
      .sort()
      .at(-1) ?? primary.updatedAt;

  /* Kaynak kimlikleri (GRID seri id'si gibi) kümedeki tüm üyelerden toplanır. */
  const sourceRefs: NonNullable<UnifiedMatch["sourceRefs"]> = {};
  for (const member of ranked) {
    for (const [source, ref] of Object.entries(member.sourceRefs ?? {})) {
      if (ref) sourceRefs[source as EsportsSourceId] = ref;
    }
  }

  const winner =
    status === "COMPLETED" && scored.scoreA !== scored.scoreB
      ? scored.scoreA > scored.scoreB
        ? "A"
        : "B"
      : undefined;

  return {
    ...primary,
    id: canonicalId(primary),
    sourceRefs,
    status,
    format,
    scoreA: scored.scoreA,
    scoreB: scored.scoreB,
    winner,
    detail,
    sources,
    sourceUrls,
    tournament: {
      ...primary.tournament,
      logoUrl: withLogo.tournament.logoUrl,
      sourceUrl: withTournamentUrl.tournament.sourceUrl,
    },
    updatedAt,
  };
}

function compareMatches(a: UnifiedMatch, b: UnifiedMatch): number {
  const statusOrder = STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
  if (statusOrder !== 0) return statusOrder;

  if (a.status === "COMPLETED") return startOf(b) - startOf(a);
  return startOf(a) - startOf(b);
}

/**
 * Tüm kaynakların maçlarını tekilleştirir ve birleştirir.
 * Dönen liste canlı → yaklaşan → tamamlanan sırasındadır.
 */
export function mergeMatches(input: UnifiedMatch[]): UnifiedMatch[] {
  const clusters: UnifiedMatch[][] = [];

  for (const match of input) {
    const key = pairKey(match);
    const start = startOf(match);

    const cluster = clusters.find((group) => {
      const head = group[0];
      if (!head || pairKey(head) !== key) return false;
      return group.some((other) => Math.abs(startOf(other) - start) <= SAME_MATCH_WINDOW_MS);
    });

    if (cluster) cluster.push(match);
    else clusters.push([match]);
  }

  return clusters.map(mergeCluster).sort(compareMatches);
}

/* -------------------------------------------------------------------------- */
/* Turnuvalar                                                                 */
/* -------------------------------------------------------------------------- */

const TOURNAMENT_ORDER: Record<UnifiedTournament["status"], number> = {
  ONGOING: 0,
  UPCOMING: 1,
  COMPLETED: 2,
};

/**
 * Maç listesinden turnuva listesi üretir. Turnuva adı, görseli, turu ve
 * durumu yalnızca toplanan gerçek maçlardan gelir.
 */
export function buildTournaments(matches: UnifiedMatch[]): UnifiedTournament[] {
  const groups = new Map<string, UnifiedMatch[]>();

  for (const match of matches) {
    const existing = groups.get(match.tournament.id);
    if (existing) existing.push(match);
    else groups.set(match.tournament.id, [match]);
  }

  const tournaments: UnifiedTournament[] = [];

  for (const [id, group] of groups) {
    const first = group[0];
    if (!first) continue;

    const times = group.map(startOf).filter((time) => time > 0);
    const teams = new Set(group.flatMap((match) => [match.teamA.id, match.teamB.id]));
    const live = group.some((match) => match.status === "LIVE");
    const upcoming = group.some((match) => match.status === "UPCOMING");
    const completed = group.some((match) => match.status === "COMPLETED");

    tournaments.push({
      id,
      name: first.tournament.name,
      stage: group.find((match) => match.tournament.stage)?.tournament.stage,
      logoUrl: group.find((match) => match.tournament.logoUrl)?.tournament.logoUrl,
      status:
        live || (upcoming && completed)
          ? "ONGOING"
          : upcoming
            ? "UPCOMING"
            : "COMPLETED",
      startAt:
        times.length > 0 ? new Date(Math.min(...times)).toISOString() : undefined,
      endAt:
        times.length > 0 ? new Date(Math.max(...times)).toISOString() : undefined,
      teamCount: teams.size,
      matchCount: group.length,
      sources: unique(group.flatMap((match) => match.sources)),
      sourceUrls: unique(
        group
          .map((match) => match.tournament.sourceUrl)
          .filter((url): url is string => Boolean(url)),
      ),
    });
  }

  return tournaments.sort((a, b) => {
    const statusOrder = TOURNAMENT_ORDER[a.status] - TOURNAMENT_ORDER[b.status];
    if (statusOrder !== 0) return statusOrder;
    return b.matchCount - a.matchCount;
  });
}

/* -------------------------------------------------------------------------- */
/* Takımlar                                                                   */
/* -------------------------------------------------------------------------- */

/**
 * Takım özetlerini toplanan maçlardan sayar: maç, galibiyet, mağlubiyet.
 * Yalnızca veri setindeki maçlar sayılır; eksik fikstür tamamlanmaz.
 * Galibiyet/mağlubiyet yalnızca tamamlanan ve skoru olan maçlardan gelir.
 */
export function buildTeams(matches: UnifiedMatch[]): UnifiedTeamSummary[] {
  const teams = new Map<string, UnifiedTeamSummary>();

  const add = (
    team: UnifiedMatch["teamA"],
    own: number,
    opponent: number,
    match: UnifiedMatch,
  ): void => {
    const existing = teams.get(team.id) ?? {
      id: team.id,
      name: team.name,
      tag: team.tag,
      logoUrl: team.logoUrl,
      matches: 0,
      wins: 0,
      losses: 0,
      sources: [],
    };

    existing.matches += 1;
    if (!existing.logoUrl && team.logoUrl) existing.logoUrl = team.logoUrl;

    if (match.status === "COMPLETED" && own !== opponent) {
      if (own > opponent) existing.wins += 1;
      else existing.losses += 1;
    }

    const time = startOf(match);
    if (
      time > 0 &&
      (!existing.lastPlayedAt || time > Date.parse(existing.lastPlayedAt))
    ) {
      existing.lastPlayedAt = new Date(time).toISOString();
    }

    existing.sources = unique([...existing.sources, ...match.sources]);
    teams.set(team.id, existing);
  };

  for (const match of matches) {
    add(match.teamA, match.scoreA, match.scoreB, match);
    add(match.teamB, match.scoreB, match.scoreA, match);
  }

  return [...teams.values()].sort(
    (a, b) => b.matches - a.matches || a.name.localeCompare(b.name, "tr"),
  );
}

/* -------------------------------------------------------------------------- */
/* Oyuncular                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Oyuncu kayıtlarını IGN slug'ına göre birleştirir. Daha güvenilir kaynak
 * (resmî API > Liquipedia > vlr.gg) temel alınır, kaynak listesi birleşir.
 */
export function mergePlayers(input: UnifiedPlayerStats[]): UnifiedPlayerStats[] {
  const byId = new Map<string, UnifiedPlayerStats>();

  for (const player of input) {
    const id = player.id || slugify(player.ign);
    const existing = byId.get(id);

    if (!existing) {
      byId.set(id, { ...player, id });
      continue;
    }

    const better =
      rank(player.sources) >= rank(existing.sources) ? player : existing;

    byId.set(id, {
      ...better,
      id,
      sources: unique([...existing.sources, ...player.sources]),
      agents: better.agents.length > 0 ? better.agents : existing.agents,
    });
  }

  return [...byId.values()].sort((a, b) => b.rating - a.rating);
}

/* -------------------------------------------------------------------------- */
/* Ajan meta                                                                  */
/* -------------------------------------------------------------------------- */

/**
 * Oyuncu satırlarındaki ajan seçim paylarından ajan meta tablosu üretir:
 * her ajan için ortalama seçim payı (0–1).
 */
export function aggregateAgentPicks(players: UnifiedPlayerStats[]): UnifiedAgentPick[] {
  const totals = new Map<
    string,
    { sum: number; count: number; iconUrl?: string }
  >();

  for (const player of players) {
    for (const pick of player.agents) {
      if (!(pick.pickRate > 0)) continue;

      const entry = totals.get(pick.name) ?? { sum: 0, count: 0 };
      entry.sum += pick.pickRate;
      entry.count += 1;
      if (!entry.iconUrl && pick.iconUrl) entry.iconUrl = pick.iconUrl;
      totals.set(pick.name, entry);
    }
  }

  return [...totals.entries()]
    .map(([name, { sum, count, iconUrl }]) => ({
      name,
      pickRate: count > 0 ? sum / count : 0,
      role: roleOf(name),
      iconUrl,
    }))
    .filter((agent) => agent.pickRate > 0)
    .sort((a, b) => b.pickRate - a.pickRate);
}
