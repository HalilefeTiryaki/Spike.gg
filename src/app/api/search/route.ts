import { NextResponse } from "next/server";
import type {
  SearchResponse,
  SearchSuggestion,
  SuggestionGroup,
} from "@/lib/search";
import { toMatchView } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";
import { slugify } from "@/services/aggregator/normalize";

/**
 * Canlı arama önerileri: `GET /api/search?q=mir`.
 *
 * Arama sayfasındaki eşleştirmenin aynısı kullanılır (aksan/büyük-küçük harf
 * duyarsız `slugify` anahtarı); sonuçlar toplanan gerçek veriden gelir. Her
 * gruptan en fazla `LIMIT` öneri döner.
 */

const LIMIT = 4;

/** Eşleşme kalitesi: baştan eşleşme, içinde geçme, eşleşme yok. */
function score(value: string | undefined, key: string): number {
  if (!value || !key) return 0;
  const slug = slugify(value);
  if (slug === key) return 3;
  if (slug.startsWith(key)) return 2;
  if (slug.includes(key)) return 1;
  return 0;
}

function rank<T>(
  items: T[],
  key: string,
  fields: (item: T) => (string | undefined)[],
): T[] {
  return items
    .map((item) => ({
      item,
      score: Math.max(...fields(item).map((field) => score(field, key))),
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}

export const revalidate = 120;

export async function GET(
  request: Request,
): Promise<NextResponse<SearchResponse>> {
  const query = new URL(request.url).searchParams.get("q")?.trim() ?? "";
  const key = slugify(query);

  if (!key) {
    return NextResponse.json({ query, total: 0, groups: [] });
  }

  const data = await fetchAggregatedEsportsData();

  const players: SearchSuggestion[] = rank(
    data.players,
    key,
    (player) => [player.ign, player.team?.name, player.team?.tag],
  )
    .slice(0, LIMIT)
    .map((player) => ({
      id: player.id,
      label: player.ign,
      hint: [player.team?.tag, player.role].filter(Boolean).join(" · ") || undefined,
      href: `/oyuncular/${encodeURIComponent(player.id)}`,
      photoUrl: player.photoUrl,
    }));

  const teams: SearchSuggestion[] = rank(data.teams, key, (team) => [
    team.name,
    team.tag,
  ])
    .slice(0, LIMIT)
    .map((team) => ({
      id: team.id,
      label: team.name,
      hint: `${team.tag} · ${team.matches} maç`,
      href: `/takimlar/${encodeURIComponent(team.id)}`,
      logoUrl: team.logoUrl,
    }));

  const tournaments: SearchSuggestion[] = rank(data.tournaments, key, (row) => [
    row.name,
    row.stage,
  ])
    .slice(0, LIMIT)
    .map((row) => ({
      id: row.id,
      label: row.name,
      hint: row.stage ?? `${row.matchCount} maç`,
      href: `/turnuvalar/${encodeURIComponent(row.id)}`,
      logoUrl: row.logoUrl,
    }));

  const matches: SearchSuggestion[] = rank(data.matches, key, (match) => [
    `${match.teamA.name} ${match.teamB.name}`,
    match.teamA.name,
    match.teamB.name,
    match.teamA.tag,
    match.teamB.tag,
    match.tournament.name,
  ])
    .slice(0, LIMIT)
    .map((match) => {
      const view = toMatchView(match);
      return {
        id: match.id,
        label: `${match.teamA.name} – ${match.teamB.name}`,
        hint: [match.tournament.name, view.timeLabel].filter(Boolean).join(" · "),
        href: `/mac/${encodeURIComponent(match.id)}`,
      };
    });

  const groups: SuggestionGroup[] = [
    { kind: "player", title: "Oyuncular", items: players },
    { kind: "team", title: "Takımlar", items: teams },
    { kind: "tournament", title: "Turnuvalar", items: tournaments },
    { kind: "match", title: "Maçlar", items: matches },
  ].filter((group) => group.items.length > 0) as SuggestionGroup[];

  return NextResponse.json({
    query,
    total: groups.reduce((sum, group) => sum + group.items.length, 0),
    groups,
  });
}
