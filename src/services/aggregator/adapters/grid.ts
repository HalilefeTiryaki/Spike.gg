/**
 * SourceCAdapter — GRID (Central Data Feed, GraphQL).
 *
 * Anahtarlı ilk kaynak: `GRID_API_KEY` tanımlıysa etkinleşir, yoksa adaptör
 * atlanır (site anahtarsız kaynaklarla çalışmaya devam eder).
 *
 * Uç nokta: GRID iki adres sunar —
 * - Open Access: `https://api-op.grid.gg/central-data/graphql`
 * - ticari erişim: `https://api.grid.gg/central-data/graphql`
 * Hangi adresin anahtara yetkili olduğu hesaba göre değiştiği için adres
 * `GRID_API_URL` ile ezilebilir; varsayılan Open Access adresidir.
 *
 * Kapsam: yalnız Valorant başlığı (`titleId: 6`), son 14 gün + gelecek 14 gün.
 * - Central Data skor taşımaz (`scoreAdvantage` burada her zaman 0); canlı skor,
 *   kazanan ve seri durumu GRID Live Data Feed / Series State API'sinden gelir
 *   (`https://api-op.grid.gg/live-data-feed/series-state/graphql`). Skor
 *   sorgusu yalnızca son 24 saatte başlamış seriler için yapılır ve birden fazla
 *   seri tek POST'ta alias'larla sorulur.
 * - Seri durumu: gelecekteki seriler yaklaşan, 3 saatten eski seriler
 *   tamamlanan sayılır. Arada başlayan seri ancak Series State yanıt verirse
 *   listeye girer (canlı). Series State yanıt vermezse skor uydurulmaz ve seri
 *   skorsız gösterilir.
 * - "TBD-1", "VAL-2" gibi yer tutucu takımlar ve GRID'in genel logosu
 *   (`…/generic`) gösterilmez.
 */

import type {
  MatchStatus,
  SourceAdapter,
  SourcePayload,
  UnifiedMatch,
} from "@/types/esports";
import { errorMessage, fetchJson } from "../http";
import { cleanText, parseSeriesFormat, toTeam } from "../normalize";

const OPEN_ACCESS_ENDPOINT = "https://api-op.grid.gg/central-data/graphql";
const FULL_ACCESS_ENDPOINT = "https://api.grid.gg/central-data/graphql";

/** Önbellek ömrü: GRID anahtarının istek kotasını korur. */
const REVALIDATE_SECONDS = 300;

const MAX_SERIES = 50;
const WINDOW_DAYS = 14;
/** Bu süreden kısa süre önce başlayan seriler hâlâ oynanıyor olabilir. */
const LIVE_GRACE_HOURS = 3;

/** Canlı skor / seri durumu — Central Data skor taşımaz. */
const STATE_ENDPOINT =
  "https://api-op.grid.gg/live-data-feed/series-state/graphql";
/** Canlı skor Central Data'dan daha sık yenilenir. */
const STATE_REVALIDATE_SECONDS = 60;
/** Skor/durum yalnızca bu süre içinde başlayan seriler için sorulur. */
const STATE_WINDOW_HOURS = 24;
/** Tek POST'ta alias'larla sorulacak en fazla seri sayısı. */
const MAX_STATE_SERIES = 8;

/** GRID'de Valorant başlığının kimliği (`titles` sorgusundan). */
const VALORANT_TITLE_ID = "6";

/** Yer tutucu takım adları: "TBD", "TBD-1", "VAL-2". */
const PLACEHOLDER_NAME = /^(tbd|val)([-\s]?\d+)?$/i;

interface GridTeamInfo {
  id: string;
  name: string;
  nameShortened?: string | null;
  logoUrl?: string | null;
}

interface GridParticipant {
  baseInfo: GridTeamInfo;
  scoreAdvantage: number;
}

interface GridSeriesNode {
  id: string;
  startTimeScheduled: string;
  format?: { name?: string; nameShortened?: string } | null;
  teams: GridParticipant[];
  tournament: {
    id: string;
    name: string;
    nameShortened?: string | null;
    logoUrl?: string | null;
  };
}

interface GridResponse {
  data?: {
    allSeries?: {
      edges: { node: GridSeriesNode }[];
    };
  };
  errors?: { message?: string }[];
}

interface GridStateTeam {
  name: string;
  score: number;
}

/** Series State yanıtı — canlı skor, canlı/tamamlanmış bilgisi. */
interface GridSeriesState {
  id: string;
  started: boolean;
  finished: boolean;
  teams: GridStateTeam[];
}

/** `s0`, `s1` … alias'ları tek yanıtta döner; `null` seri kapsam dışıdır. */
interface GridStateResponse {
  data?: Record<string, GridSeriesState | null>;
  errors?: { message?: string }[];
}

const SERIES_FIELDS = `
  id
  startTimeScheduled
  format { name nameShortened }
  teams {
    scoreAdvantage
    baseInfo { id name nameShortened logoUrl }
  }
  tournament { id name nameShortened logoUrl }
`;

/** Önbellek anahtarını uç noktaya göre ayırmak için adres çözümü. */
function endpoint(): string {
  return process.env.GRID_API_URL?.trim() || OPEN_ACCESS_ENDPOINT;
}

function apiKey(): string {
  return process.env.GRID_API_KEY?.trim() ?? "";
}

/** Ticari erişim adresi yapılandırıldıysa Open Access adresine düşülmez. */
function isFullAccess(): boolean {
  return endpoint() === FULL_ACCESS_ENDPOINT;
}

/** GRID'in genel yer tutucu görselini (takım/turnuva) kullanmaz. */
function usableLogo(url: string | null | undefined): string | undefined {
  const value = url?.trim();
  if (!value || value.endsWith("/generic")) return undefined;
  return value;
}

function isPlaceholder(name: string | undefined): boolean {
  const value = name?.trim() ?? "";
  return value.length === 0 || PLACEHOLDER_NAME.test(value);
}

async function fetchSeries(
  key: string,
  range: { from: string; to: string; direction: "ASC" | "DESC" },
): Promise<GridSeriesNode[]> {
  const query = `
    query GridValorantSeries {
      allSeries(
        first: ${MAX_SERIES}
        orderBy: StartTimeScheduled
        orderDirection: ${range.direction}
        filter: {
          titleId: "${VALORANT_TITLE_ID}"
          startTimeScheduled: { gte: "${range.from}", lte: "${range.to}" }
        }
      ) {
        edges { node { ${SERIES_FIELDS} } }
      }
    }
  `;

  const payload = await fetchJson<GridResponse>(endpoint(), {
    method: "POST",
    body: JSON.stringify({ query }),
    headers: {
      "x-api-key": key,
      "content-type": "application/json",
    },
    accept: "application/json",
    revalidateSeconds: REVALIDATE_SECONDS,
    timeoutMs: 20_000,
  });

  const error = payload.errors?.[0]?.message;
  if (error) throw new Error(`GRID: ${error}`);

  return payload.data?.allSeries?.edges?.map((edge) => edge.node) ?? [];
}

function stateQuery(ids: string[]): string {
  const parts = ids.map(
    (id, index) =>
      `s${index}: seriesState(id: "${id}") { id started finished teams { name score } }`,
  );

  return `query GridSeriesStates { ${parts.join("\n")} }`;
}

/** Son 24 saatte başlayan seriler — skor/durum yalnız bunlar için sorulur. */
function stateCandidates(nodes: GridSeriesNode[], now: number): string[] {
  return nodes
    .filter((node) => {
      const start = Date.parse(node.startTimeScheduled);
      return (
        Number.isFinite(start) &&
        start <= now &&
        start > now - STATE_WINDOW_HOURS * 3_600_000
      );
    })
    .sort(
      (a, b) =>
        Date.parse(b.startTimeScheduled) - Date.parse(a.startTimeScheduled),
    )
    .slice(0, MAX_STATE_SERIES)
    .map((node) => node.id);
}

/**
 * Series State: canlı skor ve seri durumu. Tek istekte alias'larla sorulur;
 * yanıt vermezse skor boş kalır (uydurulmaz) ve uyarı sağlık panelinde görünür.
 */
async function fetchStates(
  key: string,
  ids: string[],
  warnings: string[],
): Promise<Map<string, GridSeriesState>> {
  const states = new Map<string, GridSeriesState>();
  if (ids.length === 0) return states;

  try {
    const payload = await fetchJson<GridStateResponse>(STATE_ENDPOINT, {
      method: "POST",
      body: JSON.stringify({ query: stateQuery(ids) }),
      headers: {
        "x-api-key": key,
        "content-type": "application/json",
      },
      accept: "application/json",
      revalidateSeconds: STATE_REVALIDATE_SECONDS,
      timeoutMs: 15_000,
    });

    const error = payload.errors?.[0]?.message;
    if (error) warnings.push(`canlı skor alınamadı: GRID: ${error}`);

    for (const state of Object.values(payload.data ?? {})) {
      if (state?.id) states.set(state.id, state);
    }
  } catch (error) {
    warnings.push(`canlı skor alınamadı: ${errorMessage(error)}`);
  }

  return states;
}

function tournamentOf(node: GridSeriesNode): UnifiedMatch["tournament"] {
  const raw = cleanText(node.tournament.name) || cleanText(node.tournament.nameShortened ?? "");

  /* GRID turnuva adları "Korea Qualifier Playoffs (Groups: Group B)" biçiminde;
     parantez içi tur bilgisi olarak ayrılır, ad sadeleşir. */
  const stage = /\(([^)]+)\)\s*$/.exec(raw)?.[1]?.trim();
  const name = raw.replace(/\s*\([^)]*\)\s*$/, "").trim() || raw;

  return {
    id: `grid-${node.tournament.id}`,
    name,
    stage: stage || undefined,
    logoUrl: usableLogo(node.tournament.logoUrl),
  };
}

/**
 * Seri durumu: Central Data yalnız zaman verir. Geçmişte başlamış ve birkaç
 * saatten eski seriler tamamlanmış sayılır; az önce başlayanlar atlanır.
 */
function statusOf(startMs: number, now: number): MatchStatus | undefined {
  if (startMs > now) return "UPCOMING";
  if (startMs <= now - LIVE_GRACE_HOURS * 3_600_000) return "COMPLETED";
  return undefined;
}

function toMatch(
  node: GridSeriesNode,
  now: number,
  state: GridSeriesState | null,
): UnifiedMatch | undefined {
  const startMs = Date.parse(node.startTimeScheduled);
  if (!Number.isFinite(startMs)) return undefined;

  /* Series State varsa gerçek durum; yoksa başlangıç zamanından çıkarılır. */
  const status: MatchStatus | undefined = state
    ? state.finished
      ? "COMPLETED"
      : state.started
        ? "LIVE"
        : "UPCOMING"
    : statusOf(startMs, now);
  if (!status) return undefined;

  const home = node.teams[0]?.baseInfo;
  const away = node.teams[1]?.baseInfo;
  if (!home || !away) return undefined;
  if (home.id === away.id) return undefined;
  if (isPlaceholder(home.name) || isPlaceholder(away.name)) return undefined;

  /* Skor Series State'ten gelir; Central Data'da `scoreAdvantage` 0'dır. */
  const score = (participant: GridParticipant | undefined): number => {
    const name = participant?.baseInfo.name ?? "";
    const fromState = state?.teams.find((team) => team.name === name)?.score;
    const value = fromState ?? participant?.scoreAdvantage ?? 0;
    return Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0;
  };

  const scoreA = score(node.teams[0]);
  const scoreB = score(node.teams[1]);

  return {
    id: `grid-${node.id}`,
    /* Seri kimliği ayrıca saklanır: detay sayfası raunt verisini bununla çeker. */
    sourceRefs: { grid: node.id },
    status,
    format: parseSeriesFormat(
      node.format?.nameShortened ?? node.format?.name ?? undefined,
    ),
    scheduledAt: new Date(startMs).toISOString(),
    teamA: toTeam(home.name, {
      tag: home.nameShortened ?? undefined,
      logoUrl: usableLogo(home.logoUrl),
    }),
    teamB: toTeam(away.name, {
      tag: away.nameShortened ?? undefined,
      logoUrl: usableLogo(away.logoUrl),
    }),
    scoreA,
    scoreB,
    winner:
      status === "COMPLETED" && scoreA !== scoreB
        ? scoreA > scoreB
          ? "A"
          : "B"
        : undefined,
    tournament: tournamentOf(node),
    sources: ["grid"],
    sourceUrls: [],
    updatedAt: new Date(now).toISOString(),
  };
}

async function load(): Promise<SourcePayload> {
  const key = apiKey();
  if (!key) throw new Error("GRID_API_KEY tanımlı değil");

  const now = Date.now();
  const from = new Date(now - WINDOW_DAYS * 86_400_000).toISOString();
  const to = new Date(now + WINDOW_DAYS * 86_400_000).toISOString();
  const iso = new Date(now).toISOString();

  const [recent, upcoming] = await Promise.allSettled([
    fetchSeries(key, { from, to: iso, direction: "DESC" }),
    fetchSeries(key, { from: iso, to, direction: "ASC" }),
  ]);

  const warnings: string[] = [];
  const nodes = new Map<string, GridSeriesNode>();

  const consume = (
    result: PromiseSettledResult<GridSeriesNode[]>,
    label: string,
  ): void => {
    if (result.status === "rejected") {
      warnings.push(`${label} alınamadı: ${errorMessage(result.reason)}`);
      return;
    }

    for (const node of result.value) nodes.set(node.id, node);
  };

  consume(recent, "sonuçlar");
  consume(upcoming, "program");

  if (nodes.size === 0 && recent.status === "rejected" && upcoming.status === "rejected") {
    throw new Error(warnings.join(" · "));
  }

  /* Central Data skor taşımaz: canlı skor ve durum Series State'ten gelir. */
  const states = await fetchStates(
    key,
    stateCandidates([...nodes.values()], now),
    warnings,
  );

  const matches = new Map<string, UnifiedMatch>();

  for (const node of nodes.values()) {
    const match = toMatch(node, now, states.get(node.id) ?? null);
    if (match) matches.set(match.id, match);
  }

  return {
    matches: [...matches.values()],
    warnings: warnings.length > 0 ? warnings : undefined,
  };
}

export const gridAdapter: SourceAdapter = {
  id: "grid",
  name: isFullAccess() ? "GRID (tam erişim)" : "GRID (Open Access)",
  homepage: "https://grid.gg/",
  revalidateSeconds: REVALIDATE_SECONDS,
  enabled: () => apiKey().length > 0,
  load,
};
