/**
 * GRID Series State — maç detayı için raunt bazlı kırılım.
 *
 * Central Data yalnız seri listesini verir; oynanan haritalar, raunt raunt
 * skor ve oyuncu öldürme/ölme sayıları GRID **Series State** API'sinden gelir.
 * Bu dosya yalnızca maç detay sayfasının ihtiyaç duyduğu alanları çeker:
 *
 * - `games`    → harita (map adı, raunt skoru, toplam kill)
 * - `segments` → rauntlar (`type: "round"`), her raunt için takım ve oyuncu
 *                kill/death sayıları
 *
 * "Önemli anlar" bu gerçek raunt verisinden türetilir, uydurulmaz:
 * - **ACE**: bir oyuncunun tek rauntta 5 kill alması
 * - **CLUTCH**: kazanan takımda takım arkadaşlarının tamamı ölmüşken (her biri
 *   en az 1 ölüm) ayakta kalan oyuncunun raundu çevirmesi
 * - **4K**: tek rauntta 4 kill
 * - **MAÇ PUANI KURTARMA**: rakip haritayı kazanmaya 1 raunt uzakken (12)
 *   raundun kazanılması
 * - **UZATMA**: 24. raunt sonrası oynanan rauntlar
 * - **PİSTOL**: haritanın 1. ve 13. raundu
 *
 * Anahtar yoksa veya istek düşerse `null` döner; sayfa videosuz/rauntsuz
 * görünür ama çökmez.
 */

import type { Side } from "@/types/esports";
import { errorMessage, fetchJson } from "./http";

const STATE_ENDPOINT =
  "https://api-op.grid.gg/live-data-feed/series-state/graphql";

/** Canlı seride rauntlar eklenmeye devam ettiği için kısa önbellek. */
const REVALIDATE_SECONDS = 120;

/** Gösterilecek en fazla önemli an sayısı. */
const MAX_MOMENTS = 12;

interface GridPlayerState {
  name?: string;
  kills?: number;
  deaths?: number;
}

interface GridSegmentTeam {
  name?: string;
  side?: string;
  won?: boolean;
  kills?: number;
  deaths?: number;
  players?: GridPlayerState[];
}

interface GridSegment {
  sequenceNumber?: number;
  type?: string;
  teams?: GridSegmentTeam[];
}

interface GridGameTeam {
  name?: string;
  side?: string;
  score?: number;
  won?: boolean;
  kills?: number;
  deaths?: number;
  players?: GridPlayerState[];
}

interface GridGame {
  sequenceNumber?: number;
  map?: { name?: string } | null;
  teams?: GridGameTeam[];
  segments?: GridSegment[];
}

interface GridSeriesState {
  id?: string;
  format?: string;
  started?: boolean;
  finished?: boolean;
  games?: GridGame[];
}

interface GridSeriesStateResponse {
  data?: { seriesState?: GridSeriesState | null };
  errors?: { message?: string }[];
}

export interface SeriesMapLine {
  sequence: number;
  mapName?: string;
  scoreA: number;
  scoreB: number;
  winner?: Side;
  rounds: number;
  killsA: number;
  killsB: number;
  players: { name: string; team: Side; kills: number; deaths: number }[];
}

export interface SeriesPlayerLine {
  name: string;
  team: Side;
  kills: number;
  deaths: number;
  /** Öldürme/ölme oranı; ölüm yoksa kill sayısı döner. */
  kd: number;
}

export type MomentKind =
  | "ACE"
  | "CLUTCH"
  | "QUAD"
  | "MATCH_POINT"
  | "OVERTIME"
  | "PISTOL";

export interface SeriesMoment {
  kind: MomentKind;
  /** Madde başlığı: "ACE", "Clutch", "4K" … */
  label: string;
  mapName?: string;
  round: number;
  team?: Side;
  player?: string;
  /** Tek satır açıklama — sayılar gerçek raunt verisinden. */
  summary: string;
  /** Sıralama ağırlığı (yüksek = daha önemli). */
  weight: number;
}

export interface SeriesDetail {
  maps: SeriesMapLine[];
  players: SeriesPlayerLine[];
  moments: SeriesMoment[];
  roundCount: number;
}

const KEY = (name: string | undefined): string =>
  (name ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");

function apiKey(): string {
  return process.env.GRID_API_KEY?.trim() ?? "";
}

function stateQuery(seriesId: string): string {
  /* Seri kimliği dışarıdan gelir; GraphQL değişkeni kullanılarak kaçışlanır. */
  return `
    query MatchSeriesState($id: ID!) {
      seriesState(id: $id) {
        id
        format
        started
        finished
        games {
          sequenceNumber
          map { name }
          teams { name side score won kills deaths players { name kills deaths } }
          segments {
            sequenceNumber
            type
            teams {
              name
              side
              won
              kills
              deaths
              players { name kills deaths }
            }
          }
        }
      }
    }
  `;
}

/** A/B tarafını takım adlarından çözer; eşleşme yoksa sıraya düşer. */
function sideResolver(teamAName: string, teamBName: string) {
  const a = KEY(teamAName);
  const b = KEY(teamBName);

  return (name: string | undefined, index: number): Side => {
    const key = KEY(name);
    if (key && key === a) return "A";
    if (key && key === b) return "B";
    if (key && a && (key.includes(a) || a.includes(key))) return "A";
    if (key && b && (key.includes(b) || b.includes(key))) return "B";
    return index === 0 ? "A" : "B";
  };
}

function number(value: number | undefined): number {
  return Number.isFinite(value) && (value ?? 0) > 0 ? Math.trunc(value ?? 0) : 0;
}

/** Bir haritanın rauntlarından önemli anları çıkarır. */
function momentsOfMap(
  mapName: string | undefined,
  segments: GridSegment[],
  sideOf: (name: string | undefined, index: number) => Side,
): SeriesMoment[] {
  const moments: SeriesMoment[] = [];
  const rounds = [...segments]
    .filter((segment) => (segment.type ?? "round") === "round")
    .sort((a, b) => (a.sequenceNumber ?? 0) - (b.sequenceNumber ?? 0));

  let scoreA = 0;
  let scoreB = 0;

  for (const round of rounds) {
    const roundNo = number(round.sequenceNumber);
    const teams = round.teams ?? [];
    const teamA = teams.find((team, index) => sideOf(team.name, index) === "A");
    const teamB = teams.find((team, index) => sideOf(team.name, index) === "B");
    if (!teamA || !teamB || roundNo === 0) continue;

    const winner: Side | undefined = teamA.won ? "A" : teamB.won ? "B" : undefined;

    /* ACE / 4K: iki takımın oyuncuları da kontrol edilir. */
    for (const team of [teamA, teamB]) {
      const side = sideOf(team.name, team === teamA ? 0 : 1);
      for (const player of team.players ?? []) {
        const kills = number(player.kills);
        const name = player.name?.trim();
        if (!name) continue;

        if (kills >= 5) {
          moments.push({
            kind: "ACE",
            label: "ACE",
            mapName,
            round: roundNo,
            team: side,
            player: name,
            summary: `${name} tek rauntta 5 kill aldı (ACE).`,
            weight: 100,
          });
        } else if (kills === 4) {
          moments.push({
            kind: "QUAD",
            label: "4K",
            mapName,
            round: roundNo,
            team: side,
            player: name,
            summary: `${name} tek rauntta 4 kill aldı.`,
            weight: 55,
          });
        }
      }
    }

    /* CLUTCH: kazanan tarafta takım arkadaşları ölmüş, oyuncu ayakta. */
    if (winner) {
      const winning = winner === "A" ? teamA : teamB;
      const others = winning.players ?? [];

      for (const player of others) {
        const name = player.name?.trim();
        const kills = number(player.kills);
        const deaths = number(player.deaths);
        if (!name || deaths > 0 || kills < 2) continue;

        const teammates = others.filter((other) => other !== player);
        const lostTeammates = teammates.filter(
          (other) => number(other.deaths) > 0,
        ).length;

        if (teammates.length >= 4 && lostTeammates >= 4) {
          moments.push({
            kind: "CLUTCH",
            label: "Clutch",
            mapName,
            round: roundNo,
            team: winner,
            player: name,
            summary: `${name} takım arkadaşları düşmüşken raundu ${kills} kill ile kapattı.`,
            weight: 90,
          });
        }
      }
    }

    /* MAÇ PUANI KURTARMA: rakip 12'de, kazanan takım geriden gelip raundu aldı. */
    if (winner === "A" && scoreB >= 12 && scoreA < 12) {
      moments.push({
        kind: "MATCH_POINT",
        label: "Maç puanı kurtarma",
        mapName,
        round: roundNo,
        team: "A",
        summary: `Rakip haritayı kazanmaya 1 raunt uzaktayken raunt kazanıldı (${scoreA + 1}–${scoreB}).`,
        weight: 85,
      });
    }
    if (winner === "B" && scoreA >= 12 && scoreB < 12) {
      moments.push({
        kind: "MATCH_POINT",
        label: "Maç puanı kurtarma",
        mapName,
        round: roundNo,
        team: "B",
        summary: `Rakip haritayı kazanmaya 1 raunt uzaktayken raunt kazanıldı (${scoreA}–${scoreB + 1}).`,
        weight: 85,
      });
    }

    /* UZATMA ve PİSTOL rauntları. */
    if (roundNo > 24 && winner) {
      moments.push({
        kind: "OVERTIME",
        label: "Uzatma",
        mapName,
        round: roundNo,
        team: winner,
        summary: `Uzatma raundu ${winner} takımı tarafından kazanıldı.`,
        weight: 45,
      });
    }

    if ((roundNo === 1 || roundNo === 13) && winner) {
      moments.push({
        kind: "PISTOL",
        label: "Pistol",
        mapName,
        round: roundNo,
        team: winner,
        summary: `Haritanın ${roundNo}. raundu (pistol) kazanıldı.`,
        weight: 20,
      });
    }

    if (winner === "A") scoreA += 1;
    if (winner === "B") scoreB += 1;
  }

  return moments;
}

/**
 * Serinin harita/oyuncu kırılımını ve önemli anlarını yükler.
 * Anahtar yoksa veya istek düşerse `null`.
 */
export async function loadSeriesDetail(
  seriesId: string,
  teams: { a: string; b: string },
): Promise<SeriesDetail | null> {
  const key = apiKey();
  if (!key || !seriesId) return null;

  let payload: GridSeriesStateResponse;

  try {
    payload = await fetchJson<GridSeriesStateResponse>(STATE_ENDPOINT, {
      method: "POST",
      body: JSON.stringify({
        query: stateQuery(seriesId),
        variables: { id: seriesId },
      }),
      headers: {
        "x-api-key": key,
        "content-type": "application/json",
      },
      accept: "application/json",
      revalidateSeconds: REVALIDATE_SECONDS,
      timeoutMs: 15_000,
    });
  } catch (error) {
    console.warn(`GRID seri detayı alınamadı (${seriesId}): ${errorMessage(error)}`);
    return null;
  }

  if (payload.errors?.[0]?.message) {
    console.warn(`GRID seri detayı: ${payload.errors[0].message}`);
    return null;
  }

  const series = payload.data?.seriesState;
  if (!series?.games?.length) return null;

  const sideOf = sideResolver(teams.a, teams.b);
  const maps: SeriesMapLine[] = [];
  const totals = new Map<string, SeriesPlayerLine>();
  const moments: SeriesMoment[] = [];
  let roundCount = 0;

  for (const game of series.games) {
    const mapName = game.map?.name?.trim() || undefined;
    const gameTeams = game.teams ?? [];
    const teamA = gameTeams.find((team, index) => sideOf(team.name, index) === "A");
    const teamB = gameTeams.find((team, index) => sideOf(team.name, index) === "B");
    if (!teamA || !teamB) continue;

    const rounds = (game.segments ?? []).filter(
      (segment) => (segment.type ?? "round") === "round",
    );
    roundCount += rounds.length;

    const players: SeriesMapLine["players"] = [];

    for (const [team, side] of [
      [teamA, "A"],
      [teamB, "B"],
    ] as const) {
      for (const player of team.players ?? []) {
        const name = player.name?.trim();
        if (!name) continue;

        const kills = number(player.kills);
        const deaths = number(player.deaths);
        players.push({ name, team: side, kills, deaths });

        const key = `${side}:${name}`;
        const existing = totals.get(key) ?? { name, team: side, kills: 0, deaths: 0, kd: 0 };
        existing.kills += kills;
        existing.deaths += deaths;
        existing.kd = existing.deaths > 0 ? existing.kills / existing.deaths : existing.kills;
        totals.set(key, existing);
      }
    }

    const scoreA = number(teamA.score);
    const scoreB = number(teamB.score);

    maps.push({
      sequence: number(game.sequenceNumber) || maps.length + 1,
      mapName,
      scoreA,
      scoreB,
      winner:
        teamA.won || scoreA > scoreB
          ? scoreA === scoreB
            ? undefined
            : "A"
          : teamB.won || scoreB > scoreA
            ? "B"
            : undefined,
      rounds: rounds.length,
      killsA: number(teamA.kills),
      killsB: number(teamB.kills),
      players,
    });

    moments.push(...momentsOfMap(mapName, rounds, sideOf));
  }

  if (maps.length === 0) return null;

  return {
    maps,
    players: [...totals.values()].sort((a, b) => b.kills - a.kills),
    /* Aynı rauntta birden fazla an olabilir; ağırlık, sonra raunt sırası. */
    moments: [...moments]
      .sort((a, b) => b.weight - a.weight || b.round - a.round)
      .slice(0, MAX_MOMENTS),
    roundCount,
  };
}
