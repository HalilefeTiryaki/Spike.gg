import type { RawPlayerStat } from "./types";

/* -------------------------------------------------------------------------- */
/* Takımlar                                                                    */
/* -------------------------------------------------------------------------- */

export interface TeamRef {
  name: string;
  tag: string;
}

/**
 * Takım logoları kulüplerin kendi görselleridir: `public/teams/<etiket>.png`
 * (örn. `sen.png`, `g2.png`). Burada yalnızca isim ve etiket tutulur; logo
 * çizilmez, koddan üretilmez.
 */
export const TEAMS: Record<string, TeamRef> = {
  SEN: { name: "Sentinels", tag: "SEN" },
  LEV: { name: "Leviatán", tag: "LEV" },
  FNC: { name: "Fnatic", tag: "FNC" },
  TH: { name: "Team Heretics", tag: "TH" },
  PRX: { name: "Paper Rex", tag: "PRX" },
  DRX: { name: "DRX", tag: "DRX" },
  G2: { name: "G2 Esports", tag: "G2" },
  EDG: { name: "EDward Gaming", tag: "EDG" },
  T1: { name: "T1", tag: "T1" },
  TL: { name: "Team Liquid", tag: "TL" },
};

/* -------------------------------------------------------------------------- */
/* Maçlar                                                                      */
/* -------------------------------------------------------------------------- */

export type MatchStatus = "LIVE" | "UPCOMING" | "COMPLETED";

export interface MockMatch {
  id: string;
  tournament: string;
  stage: string;
  format: "BO1" | "BO3" | "BO5";
  status: MatchStatus;
  /** Saat / "CANLI" / "Dün" gibi hazır etiket (hidrasyon farkı olmasın diye) */
  timeLabel: string;
  mapLabel: string;
  teamA: TeamRef;
  teamB: TeamRef;
  scoreA: number;
  scoreB: number;
  winner?: "A" | "B";
}

export const LIVE_MATCHES: MockMatch[] = [
  {
    id: "m-live-1",
    tournament: "VCT 2026 · Masters Toronto",
    stage: "Playoffs · Upper Round 2",
    format: "BO3",
    status: "LIVE",
    timeLabel: "CANLI",
    mapLabel: "Ascent · 9–7",
    teamA: TEAMS.SEN!,
    teamB: TEAMS.LEV!,
    scoreA: 1,
    scoreB: 0,
  },
  {
    id: "m-live-2",
    tournament: "VCT 2026 · EMEA Stage 1",
    stage: "Group A",
    format: "BO3",
    status: "LIVE",
    timeLabel: "CANLI",
    mapLabel: "Split · 11–9",
    teamA: TEAMS.FNC!,
    teamB: TEAMS.TH!,
    scoreA: 0,
    scoreB: 1,
  },
  {
    id: "m-live-3",
    tournament: "VCT 2026 · Pacific Stage 1",
    stage: "Playoffs · Lower Final",
    format: "BO5",
    status: "LIVE",
    timeLabel: "CANLI",
    mapLabel: "Lotus · 4–2",
    teamA: TEAMS.PRX!,
    teamB: TEAMS.DRX!,
    scoreA: 1,
    scoreB: 1,
  },
];

export const UPCOMING_MATCHES: MockMatch[] = [
  {
    id: "m-up-1",
    tournament: "VCT 2026 · Masters Toronto",
    stage: "Playoffs · Alt tur 2",
    format: "BO3",
    status: "UPCOMING",
    timeLabel: "11 Ara",
    mapLabel: "Harita: TBD",
    teamA: TEAMS.G2!,
    teamB: TEAMS.EDG!,
    scoreA: 0,
    scoreB: 0,
  },
  {
    id: "m-up-2",
    tournament: "VCT 2026 · Pacific Stage 1",
    stage: "Group B",
    format: "BO3",
    status: "UPCOMING",
    timeLabel: "20:30",
    mapLabel: "Harita: TBD",
    teamA: TEAMS.T1!,
    teamB: TEAMS.DRX!,
    scoreA: 0,
    scoreB: 0,
  },
  {
    id: "m-up-3",
    tournament: "VCT 2026 · EMEA Stage 1",
    stage: "Group A",
    format: "BO3",
    status: "UPCOMING",
    timeLabel: "Yarın 17:00",
    mapLabel: "Harita: TBD",
    teamA: TEAMS.TH!,
    teamB: TEAMS.TL!,
    scoreA: 0,
    scoreB: 0,
  },
];

export const COMPLETED_MATCHES: MockMatch[] = [
  {
    id: "m-done-1",
    tournament: "VCT 2026 · Masters Toronto",
    stage: "Playoffs · Upper Round 1",
    format: "BO3",
    status: "COMPLETED",
    timeLabel: "2–1",
    mapLabel: "Sunset · Corrode · Haven",
    teamA: TEAMS.FNC!,
    teamB: TEAMS.TL!,
    scoreA: 2,
    scoreB: 1,
    winner: "A",
  },
  {
    id: "m-done-2",
    tournament: "VCT 2026 · Americas Stage 1",
    stage: "Group A",
    format: "BO3",
    status: "COMPLETED",
    timeLabel: "0–2",
    mapLabel: "Ascent · Abyss",
    teamA: TEAMS.SEN!,
    teamB: TEAMS.G2!,
    scoreA: 0,
    scoreB: 2,
    winner: "B",
  },
];

/* -------------------------------------------------------------------------- */
/* Liderlik tablosu — ham sayaçlar (240 raunt ≈ 10 harita)                    */
/* -------------------------------------------------------------------------- */

export interface LeaderboardSeed {
  ign: string;
  team: TeamRef;
  agent: string;
  role: string;
  stats: RawPlayerStat;
}

export const LEADERBOARD_SEED: LeaderboardSeed[] = [
  {
    ign: "zekken",
    team: TEAMS.SEN!,
    agent: "Jett",
    role: "Duelist",
    stats: {
      kills: 198, deaths: 172, assists: 44,
      damageDealt: 39400, roundsPlayed: 240, roundsWithKast: 176,
      headshots: 52, bodyshots: 132, legshots: 14,
      firstBloods: 34, firstDeaths: 21, multiKillBonus: 320,
    },
  },
  {
    ign: "something",
    team: TEAMS.PRX!,
    agent: "Raze",
    role: "Duelist",
    stats: {
      kills: 210, deaths: 190, assists: 40,
      damageDealt: 40200, roundsPlayed: 240, roundsWithKast: 170,
      headshots: 58, bodyshots: 140, legshots: 16,
      firstBloods: 42, firstDeaths: 28, multiKillBonus: 380,
    },
  },
  {
    ign: "Alfajer",
    team: TEAMS.FNC!,
    agent: "Killjoy",
    role: "Sentinel",
    stats: {
      kills: 182, deaths: 158, assists: 52,
      damageDealt: 36800, roundsPlayed: 240, roundsWithKast: 178,
      headshots: 44, bodyshots: 118, legshots: 20,
      firstBloods: 22, firstDeaths: 18, multiKillBonus: 260,
    },
  },
  {
    ign: "Demon1",
    team: TEAMS.LEV!,
    agent: "Neon",
    role: "Duelist",
    stats: {
      kills: 201, deaths: 186, assists: 33,
      damageDealt: 38600, roundsPlayed: 240, roundsWithKast: 168,
      headshots: 62, bodyshots: 124, legshots: 16,
      firstBloods: 38, firstDeaths: 26, multiKillBonus: 340,
    },
  },
  {
    ign: "Chronicle",
    team: TEAMS.FNC!,
    agent: "Sova",
    role: "Initiator",
    stats: {
      kills: 164, deaths: 151, assists: 96,
      damageDealt: 33200, roundsPlayed: 240, roundsWithKast: 190,
      headshots: 40, bodyshots: 106, legshots: 18,
      firstBloods: 18, firstDeaths: 14, multiKillBonus: 180,
    },
  },
  {
    ign: "Flashback",
    team: TEAMS.DRX!,
    agent: "Fade",
    role: "Initiator",
    stats: {
      kills: 190, deaths: 168, assists: 62,
      damageDealt: 37200, roundsPlayed: 240, roundsWithKast: 176,
      headshots: 48, bodyshots: 116, legshots: 14,
      firstBloods: 28, firstDeaths: 20, multiKillBonus: 280,
    },
  },
  {
    ign: "CHICHOO",
    team: TEAMS.EDG!,
    agent: "Cypher",
    role: "Sentinel",
    stats: {
      kills: 176, deaths: 156, assists: 58,
      damageDealt: 35400, roundsPlayed: 240, roundsWithKast: 182,
      headshots: 42, bodyshots: 112, legshots: 16,
      firstBloods: 20, firstDeaths: 16, multiKillBonus: 240,
    },
  },
  {
    ign: "JonahP",
    team: TEAMS.G2!,
    agent: "Omen",
    role: "Controller",
    stats: {
      kills: 172, deaths: 160, assists: 78,
      damageDealt: 34600, roundsPlayed: 240, roundsWithKast: 187,
      headshots: 38, bodyshots: 108, legshots: 18,
      firstBloods: 16, firstDeaths: 15, multiKillBonus: 200,
    },
  },
  {
    ign: "benjyfishy",
    team: TEAMS.TH!,
    agent: "Tejo",
    role: "Flex",
    stats: {
      kills: 168, deaths: 158, assists: 84,
      damageDealt: 33800, roundsPlayed: 240, roundsWithKast: 184,
      headshots: 40, bodyshots: 104, legshots: 16,
      firstBloods: 17, firstDeaths: 16, multiKillBonus: 210,
    },
  },
  {
    ign: "boaster",
    team: TEAMS.FNC!,
    agent: "Viper",
    role: "Controller",
    stats: {
      kills: 128, deaths: 174, assists: 108,
      damageDealt: 26400, roundsPlayed: 240, roundsWithKast: 186,
      headshots: 26, bodyshots: 84, legshots: 12,
      firstBloods: 10, firstDeaths: 18, multiKillBonus: 120,
    },
  },
];

/* -------------------------------------------------------------------------- */
/* Harita meta                                                                 */
/* -------------------------------------------------------------------------- */

export interface MapMeta {
  name: string;
  pickRate: number; // 0–1
  winRate: number; // 0–1
  attackWinRate: number; // 0–1
}

export const MAP_META: MapMeta[] = [
  { name: "Ascent", pickRate: 0.91, winRate: 0.52, attackWinRate: 0.47 },
  { name: "Sunset", pickRate: 0.84, winRate: 0.49, attackWinRate: 0.55 },
  { name: "Lotus", pickRate: 0.79, winRate: 0.51, attackWinRate: 0.53 },
  { name: "Abyss", pickRate: 0.72, winRate: 0.48, attackWinRate: 0.45 },
  { name: "Corrode", pickRate: 0.66, winRate: 0.5, attackWinRate: 0.51 },
];

/* -------------------------------------------------------------------------- */
/* Ajan meta                                                                   */
/* -------------------------------------------------------------------------- */

export interface AgentMeta {
  name: string;
  role: string;
  pickRate: number; // 0–1
  winRate: number; // 0–1
}

export const AGENT_META: AgentMeta[] = [
  { name: "Vyse", role: "Sentinel", pickRate: 0.78, winRate: 0.54 },
  { name: "Neon", role: "Duelist", pickRate: 0.71, winRate: 0.52 },
  { name: "Tejo", role: "Initiator", pickRate: 0.64, winRate: 0.53 },
  { name: "Omen", role: "Controller", pickRate: 0.58, winRate: 0.5 },
  { name: "Waylay", role: "Duelist", pickRate: 0.49, winRate: 0.47 },
];

/* -------------------------------------------------------------------------- */
/* Öne çıkan turnuva                                                           */
/* -------------------------------------------------------------------------- */

export const FEATURED_TOURNAMENT = {
  eyebrow: "VCT 2026 · Masters",
  name: "Masters Toronto",
  location: "Toronto, Kanada",
  dates: "5–21 Aralık 2026",
  prizePool: "$1.000.000",
  teams: 16,
  matchesPlayed: 74,
  mapsInPool: 7,
  stage: "Playoffs · Upper Round 2",
};

/* -------------------------------------------------------------------------- */
/* Haber akışı                                                                 */
/* -------------------------------------------------------------------------- */

export interface NewsItem {
  tag: string;
  title: string;
  time: string;
  tone: "accent" | "default";
}

export const NEWS: NewsItem[] = [
  {
    tag: "Transfer",
    title: "Sentinels, kadrosuna genç duelist transferini tamamladı",
    time: "32 dk önce",
    tone: "accent",
  },
  {
    tag: "Analiz",
    title: "Corrode haritası meta'ya girdi: saldırı tarafı yükselişte",
    time: "2 sa önce",
    tone: "default",
  },
  {
    tag: "Turnuva",
    title: "Masters Toronto bracket'i açıklandı — ölüm grubu belli oldu",
    time: "5 sa önce",
    tone: "default",
  },
];

/* -------------------------------------------------------------------------- */
/* Playoff bracket'i — Masters Toronto (8 takım)                                */
/* -------------------------------------------------------------------------- */

export type BracketStatus = "COMPLETED" | "LIVE" | "UPCOMING";

export interface BracketMatch {
  id: string;
  format: "BO3" | "BO5";
  status: BracketStatus;
  /** Tarih etiketi; yaklaşan maçlarda gün, tamamlananlarda oynandığı gün */
  timeLabel: string;
  teamA?: TeamRef;
  teamB?: TeamRef;
  /** Takım henüz belli değilse yerine yazılan açıklama ("M1 galibi") */
  placeholderA?: string;
  placeholderB?: string;
  scoreA?: number;
  scoreB?: number;
  winner?: "A" | "B";
  /** Canlı maçta oynanan harita ve raunt skoru */
  detail?: string;
}

export interface BracketRoundSeed {
  title: string;
  matches: BracketMatch[];
}

export const UPPER_BRACKET: BracketRoundSeed[] = [
  {
    title: "Üst çeyrek final",
    matches: [
      {
        id: "u-qf-1",
        format: "BO3",
        status: "COMPLETED",
        timeLabel: "6 Ara",
        teamA: TEAMS.FNC!,
        teamB: TEAMS.TH!,
        scoreA: 2,
        scoreB: 1,
        winner: "A",
      },
      {
        id: "u-qf-2",
        format: "BO3",
        status: "COMPLETED",
        timeLabel: "6 Ara",
        teamA: TEAMS.PRX!,
        teamB: TEAMS.EDG!,
        scoreA: 2,
        scoreB: 1,
        winner: "A",
      },
      {
        id: "u-qf-3",
        format: "BO3",
        status: "COMPLETED",
        timeLabel: "7 Ara",
        teamA: TEAMS.SEN!,
        teamB: TEAMS.DRX!,
        scoreA: 2,
        scoreB: 0,
        winner: "A",
      },
      {
        id: "u-qf-4",
        format: "BO3",
        status: "COMPLETED",
        timeLabel: "7 Ara",
        teamA: TEAMS.LEV!,
        teamB: TEAMS.G2!,
        scoreA: 2,
        scoreB: 1,
        winner: "A",
      },
    ],
  },
  {
    title: "Üst yarı final",
    matches: [
      {
        id: "u-sf-1",
        format: "BO3",
        status: "LIVE",
        timeLabel: "Canlı",
        teamA: TEAMS.SEN!,
        teamB: TEAMS.LEV!,
        scoreA: 1,
        scoreB: 0,
        detail: "Ascent · 9–7",
      },
      {
        id: "u-sf-2",
        format: "BO3",
        status: "COMPLETED",
        timeLabel: "10 Ara",
        teamA: TEAMS.FNC!,
        teamB: TEAMS.PRX!,
        scoreA: 2,
        scoreB: 0,
        winner: "A",
      },
    ],
  },
  {
    title: "Üst final",
    matches: [
      {
        id: "u-final",
        format: "BO3",
        status: "UPCOMING",
        timeLabel: "13 Ara",
        teamA: TEAMS.FNC!,
        placeholderB: "SEN / LEV galibi",
      },
    ],
  },
];

export const LOWER_BRACKET: BracketRoundSeed[] = [
  {
    title: "Alt tur 1",
    matches: [
      {
        id: "l-r1-1",
        format: "BO3",
        status: "COMPLETED",
        timeLabel: "8 Ara",
        teamA: TEAMS.G2!,
        teamB: TEAMS.TH!,
        scoreA: 2,
        scoreB: 0,
        winner: "A",
      },
      {
        id: "l-r1-2",
        format: "BO3",
        status: "COMPLETED",
        timeLabel: "8 Ara",
        teamA: TEAMS.EDG!,
        teamB: TEAMS.DRX!,
        scoreA: 2,
        scoreB: 1,
        winner: "A",
      },
    ],
  },
  {
    title: "Alt tur 2",
    matches: [
      {
        id: "l-r2-1",
        format: "BO3",
        status: "UPCOMING",
        timeLabel: "11 Ara",
        teamA: TEAMS.G2!,
        teamB: TEAMS.EDG!,
      },
    ],
  },
  {
    title: "Alt final",
    matches: [
      {
        id: "l-final",
        format: "BO3",
        status: "UPCOMING",
        timeLabel: "14 Ara",
        teamA: TEAMS.PRX!,
        placeholderB: "G2 / EDG galibi",
      },
    ],
  },
];

export const GRAND_FINAL: BracketMatch = {
  id: "grand-final",
  format: "BO5",
  status: "UPCOMING",
  timeLabel: "21 Ara",
  placeholderA: "Üst final galibi",
  placeholderB: "Alt final galibi",
};
