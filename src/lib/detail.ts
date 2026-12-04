/**
 * Detay sayfalarının veri aramaları — toplanmış veri seti üzerinde saf
 * filtreler. Ayrı bir veri kaynağı yok; her sayfa aynı `UnifiedEsportsData`
 * içinden kendi kaydını bulur.
 */

import type {
  EsportsSourceId,
  UnifiedEsportsData,
  UnifiedMatch,
  UnifiedPlayerStats,
  UnifiedTeamSummary,
  UnifiedTournament,
} from "@/types/esports";
import { buildTournaments } from "@/services/aggregator/dedupe";
import { slugify } from "@/services/aggregator/normalize";

const LEGACY_ID_PREFIXES: { prefix: string; source: EsportsSourceId }[] = [
  { prefix: "grid-", source: "grid" },
  { prefix: "vlr-", source: "vlr" },
  { prefix: "liquipedia-", source: "liquipedia" },
];

/**
 * Maçı kimlikle bulur. Maç kimlikleri kaynaktan bağımsızdır (`m-…`); daha önce
 * üretilmiş `grid-…` / `vlr-…` biçimli bağlantılar da kaynak kimliği (`sourceRefs`)
 * üzerinden çözülür, böylece eski bağlantılar 404 vermez.
 */
export function findMatch(
  data: UnifiedEsportsData,
  id: string,
): UnifiedMatch | undefined {
  const direct = data.matches.find((match) => match.id === id);
  if (direct) return direct;

  for (const { prefix, source } of LEGACY_ID_PREFIXES) {
    if (!id.startsWith(prefix)) continue;
    const ref = id.slice(prefix.length);
    const match = data.matches.find(
      (entry) => entry.sourceRefs?.[source] === ref,
    );
    if (match) return match;
  }

  return undefined;
}

export function findTeam(
  data: UnifiedEsportsData,
  id: string,
): UnifiedTeamSummary | undefined {
  return data.teams.find((team) => team.id === id);
}

export function findPlayer(
  data: UnifiedEsportsData,
  id: string,
): UnifiedPlayerStats | undefined {
  return (
    data.players.find((player) => player.id === id) ??
    data.players.find((player) => player.ign.toLowerCase() === id.toLowerCase())
  );
}

export function findTournament(
  data: UnifiedEsportsData,
  id: string,
): UnifiedTournament | undefined {
  return data.tournaments.find((tournament) => tournament.id === id);
}

/**
 * Turnuvayı id ile bulur; bulamazsa ada (slug) düşer.
 *
 * Turnuva kimliği birleştirmeye göre kaynağın kimliğidir (GRID id'si veya vlr
 * slug'ı). Aynı turnuva iki toplama arasında farklı kaynaktan "kazanan"
 * alabildiği için kimlik değişebilir; bu yüzden ad eşleşmesi de denenir ve son
 * çare olarak maçlardan turnuva yeniden kurulur. Böylece eski bir bağlantı
 * 404 yerine doğru sayfayı açar.
 */
export function resolveTournament(
  data: UnifiedEsportsData,
  id: string,
): { tournament: UnifiedTournament; matches: UnifiedMatch[] } | undefined {
  const direct = data.tournaments.find((tournament) => tournament.id === id);
  if (direct) {
    return {
      tournament: direct,
      matches: data.matches.filter(
        (match) => match.tournament.id === direct.id,
      ),
    };
  }

  const byName = data.tournaments.find(
    (tournament) => slugify(tournament.name) === id,
  );
  if (byName) {
    return {
      tournament: byName,
      matches: data.matches.filter((match) => match.tournament.id === byName.id),
    };
  }

  const matches = data.matches.filter(
    (match) =>
      match.tournament.id === id || slugify(match.tournament.name) === id,
  );
  if (matches.length === 0) return undefined;

  const built = buildTournaments(matches).sort(
    (a, b) => b.matchCount - a.matchCount,
  );
  const tournament = built[0];

  return tournament ? { tournament, matches } : undefined;
}

/** Bir takımın tüm maçları (canlı → yaklaşan → tamamlanan sırası korunur). */
export function teamMatches(
  data: UnifiedEsportsData,
  teamId: string,
): UnifiedMatch[] {
  return data.matches.filter(
    (match) => match.teamA.id === teamId || match.teamB.id === teamId,
  );
}

/** İki takımın birbiriyle oynadığı maçlar. */
export function headToHead(
  data: UnifiedEsportsData,
  teamAId: string,
  teamBId: string,
): UnifiedMatch[] {
  return data.matches.filter((match) => {
    const ids = [match.teamA.id, match.teamB.id];
    return ids.includes(teamAId) && ids.includes(teamBId);
  });
}

/** Turnuvanın maçları — tur (stage) bazında gruplanır. */
export function tournamentMatches(
  data: UnifiedEsportsData,
  tournamentId: string,
): UnifiedMatch[] {
  return data.matches.filter(
    (match) => match.tournament.id === tournamentId,
  );
}

/** Turnuvada görülen takımlar, maç sayısına göre. */
export function tournamentTeams(
  matches: UnifiedMatch[],
): {
  id: string;
  name: string;
  tag: string;
  logoUrl?: string;
  matches: number;
  wins: number;
  losses: number;
}[] {
  const teams = new Map<
    string,
    {
      id: string;
      name: string;
      tag: string;
      logoUrl?: string;
      matches: number;
      wins: number;
      losses: number;
    }
  >();

  for (const match of matches) {
    for (const [team, own, opponent] of [
      [match.teamA, match.scoreA, match.scoreB],
      [match.teamB, match.scoreB, match.scoreA],
    ] as const) {
      const entry = teams.get(team.id) ?? {
        id: team.id,
        name: team.name,
        tag: team.tag,
        logoUrl: team.logoUrl,
        matches: 0,
        wins: 0,
        losses: 0,
      };

      entry.matches += 1;
      if (!entry.logoUrl && team.logoUrl) entry.logoUrl = team.logoUrl;

      if (match.status === "COMPLETED" && own !== opponent) {
        if (own > opponent) entry.wins += 1;
        else entry.losses += 1;
      }

      teams.set(team.id, entry);
    }
  }

  return [...teams.values()].sort(
    (a, b) => b.matches - a.matches || a.name.localeCompare(b.name, "tr"),
  );
}
