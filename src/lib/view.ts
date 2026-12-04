/**
 * Sunum modeli — birleşik veriyi bileşenlerin beklediği hafif görünümlere çevirir.
 *
 * Arayüz bileşenleri kaynak tipi bilmez; yalnızca bu tipleri görür. Böylece
 * veri kaynağı değiştiğinde (resmî API açıldığında) bileşenler değişmez.
 */

import type {
  EsportsSourceId,
  MatchStatus,
  SeriesFormat,
  UnifiedMatch,
  UnifiedPlayerStats,
  UnifiedTeamSummary,
  UnifiedTournament,
} from "@/types/esports";
import { formatDay, relativeTimeLabel } from "@/services/aggregator/normalize";

export interface TeamView {
  name: string;
  tag: string;
  logoUrl?: string;
}

export interface MatchView {
  id: string;
  tournament: string;
  stage?: string;
  format?: SeriesFormat;
  status: MatchStatus;
  timeLabel: string;
  detail?: string;
  teamA: TeamView;
  teamB: TeamView;
  scoreA: number;
  scoreB: number;
  winner?: "A" | "B";
  sourceLabel: string;
  sources: EsportsSourceId[];
  href?: string;
  /** Sitedeki maç detay sayfası. */
  detailHref: string;
}

export interface PlayerRowView {
  /** Oyuncu detay sayfası için kimlik (IGN slug'ı). */
  id: string;
  ign: string;
  country?: string;
  teamTag?: string;
  agent: string;
  role?: string;
  /** Kaynağın verdiği profil fotoğrafı (yoksa `public/players/` dosyası). */
  photoUrl?: string;
  /** En çok oynadığı ajanın ikon adresi (kaynak veriyorsa). */
  agentIconUrl?: string;
  rating: number;
  acs: number;
  kd: number;
}

export interface AgentMetaView {
  name: string;
  role?: string;
  pickRate: number;
  iconUrl?: string;
}

export interface TournamentView {
  id: string;
  name: string;
  stage?: string;
  logoUrl?: string;
  status: UnifiedTournament["status"];
  datesLabel?: string;
  matchCount: number;
  teamCount: number;
  sourceLabel: string;
  sources: EsportsSourceId[];
  href?: string;
  /** Sitedeki turnuva detay sayfası. */
  detailHref: string;
}

export interface TeamSummaryView {
  id: string;
  name: string;
  tag: string;
  logoUrl?: string;
  matches: number;
  wins: number;
  losses: number;
  /** Tamamlanan maçlarda kazanma oranı (0–1); maç yoksa 0. */
  winRate: number;
  lastPlayedLabel?: string;
  sourceLabel: string;
  /** Sitedeki takım detay sayfası. */
  detailHref: string;
}

const SOURCE_LABELS: Record<EsportsSourceId, string> = {
  vlr: "VLR.gg",
  liquipedia: "Liquipedia",
  official: "Resmî API",
  grid: "GRID",
};

export function sourceLabel(sources: EsportsSourceId[]): string {
  return sources.map((source) => SOURCE_LABELS[source] ?? source).join(" + ");
}

const STATUS_LABELS: Record<TournamentView["status"], string> = {
  ONGOING: "Sürüyor",
  UPCOMING: "Yaklaşan",
  COMPLETED: "Bitti",
};

export function tournamentStatusLabel(status: TournamentView["status"]): string {
  return STATUS_LABELS[status];
}

/** Maçı kart/şerit görünümüne çevirir. Saat etiketi sunucuda üretilir. */
export function toMatchView(match: UnifiedMatch, now = Date.now()): MatchView {
  const timeLabel =
    match.status === "LIVE"
      ? "CANLI"
      : match.status === "COMPLETED"
        ? formatDay(match.scheduledAt)
        : match.status === "CANCELLED"
          ? "İptal"
          : relativeTimeLabel(match.scheduledAt, now);

  return {
    id: match.id,
    tournament: match.tournament.name,
    stage: match.tournament.stage,
    format: match.format,
    status: match.status,
    timeLabel,
    detail: match.detail,
    teamA: {
      name: match.teamA.name,
      tag: match.teamA.tag,
      logoUrl: match.teamA.logoUrl,
    },
    teamB: {
      name: match.teamB.name,
      tag: match.teamB.tag,
      logoUrl: match.teamB.logoUrl,
    },
    scoreA: match.scoreA,
    scoreB: match.scoreB,
    winner: match.winner,
    sourceLabel: sourceLabel(match.sources),
    sources: match.sources,
    href: match.sourceUrls[0],
    detailHref: `/mac/${encodeURIComponent(match.id)}`,
  };
}

/** Oyuncu satırını liderlik tablosu görünümüne çevirir. */
export function toPlayerRow(player: UnifiedPlayerStats): PlayerRowView {
  return {
    id: player.id,
    ign: player.ign,
    country: player.country,
    teamTag: player.team?.tag,
    agent: player.agent ?? "—",
    role: player.role,
    photoUrl: player.photoUrl,
    agentIconUrl: player.agents[0]?.iconUrl,
    rating: player.rating,
    acs: player.acs,
    kd: player.kd,
  };
}

/** Takım özetini liste görünümüne çevirir. */
export function toTeamSummary(team: UnifiedTeamSummary): TeamSummaryView {
  const decided = team.wins + team.losses;

  return {
    id: team.id,
    name: team.name,
    tag: team.tag,
    logoUrl: team.logoUrl,
    matches: team.matches,
    wins: team.wins,
    losses: team.losses,
    winRate: decided > 0 ? team.wins / decided : 0,
    lastPlayedLabel: team.lastPlayedAt
      ? formatDay(team.lastPlayedAt)
      : undefined,
    sourceLabel: sourceLabel(team.sources),
    detailHref: `/takimlar/${encodeURIComponent(team.id)}`,
  };
}

/** Turnuvayı liste/özet görünümüne çevirir. */
export function toTournamentView(tournament: UnifiedTournament): TournamentView {
  const start = tournament.startAt ? formatDay(tournament.startAt) : undefined;
  const end = tournament.endAt ? formatDay(tournament.endAt) : undefined;

  const datesLabel =
    start && end
      ? start === end
        ? start
        : `${start} – ${end}`
      : (start ?? end);

  return {
    id: tournament.id,
    name: tournament.name,
    stage: tournament.stage,
    logoUrl: tournament.logoUrl,
    status: tournament.status,
    datesLabel,
    matchCount: tournament.matchCount,
    teamCount: tournament.teamCount,
    sourceLabel: sourceLabel(tournament.sources),
    sources: tournament.sources,
    href: tournament.sourceUrls[0],
    detailHref: `/turnuvalar/${encodeURIComponent(tournament.id)}`,
  };
}

/** Verinin üretildiği anı okunur etikete çevirir: "3 Ara 18:04". */
export function generatedAtLabel(iso: string): string {
  return `${formatDay(iso)} ${new Intl.DateTimeFormat("tr-TR", {
    timeZone: "Europe/Istanbul",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(iso))}`;
}
