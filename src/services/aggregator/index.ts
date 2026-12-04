/**
 * Toplayıcı (aggregator) — tüm kaynak adaptörlerini paralel çalıştırır,
 * sonuçları tekilleştirir ve tek bir `UnifiedEsportsData` döndürür.
 *
 * Davranış:
 * - Adaptörler `Promise.allSettled` ile paralel çalışır; biri düşerse diğerleri
 *   veri vermeye devam eder (hata toleransı).
 * - Her adaptörün kendi önbellek ömrü vardır (`next.revalidate`); sayfa da
 *   `AGGREGATOR_REVALIDATE_SECONDS` ile yenilenir (ISR).
 * - Hiçbir kaynak veri veremezse son başarılı veri `stale: true` ile döner;
 *   o da yoksa boş ama çökmeyen bir veri seti döner.
 * - Bu fonksiyon asla fırlatmaz: sayfa ve API her koşulda yanıt verir.
 */

import type {
  SourceAdapter,
  SourceHealth,
  SourcePayload,
  UnifiedEsportsData,
} from "@/types/esports";
import { gridAdapter } from "./adapters/grid";
import { liquipediaAdapter } from "./adapters/liquipedia";
import { officialApiAdapter } from "./adapters/official-api";
import { vlrAdapter } from "./adapters/vlr";
import {
  aggregateAgentPicks,
  buildTeams,
  buildTournaments,
  mergeMatches,
  mergePlayers,
} from "./dedupe";
import { errorMessage } from "./http";
import { resolvePlayerPhotos } from "./player-photos";

/** Sayfa/API yenileme aralığı (saniye). */
export const AGGREGATOR_REVALIDATE_SECONDS = 120;

/**
 * Adaptör sırası: resmî API (varsa) → GRID (anahtar varsa) → vlr.gg →
 * Liquipedia. Tekilleştirmede bu sıra güvenilirlik önceliği olarak kullanılır.
 */
const ADAPTERS: SourceAdapter[] = [
  officialApiAdapter,
  gridAdapter,
  vlrAdapter,
  liquipediaAdapter,
];

interface AdapterRun {
  health: SourceHealth;
  payload: SourcePayload;
}

/** Son başarılı veri — tüm kaynaklar düştüğünde gösterilir. */
let lastGood: UnifiedEsportsData | null = null;

async function runAdapter(adapter: SourceAdapter): Promise<AdapterRun> {
  const startedAt = Date.now();
  const fetchedAt = new Date().toISOString();

  if (!adapter.enabled()) {
    return {
      health: {
        id: adapter.id,
        name: adapter.name,
        homepage: adapter.homepage,
        status: "disabled",
        itemCount: 0,
        latencyMs: 0,
        fetchedAt,
        revalidateSeconds: adapter.revalidateSeconds,
      },
      payload: {},
    };
  }

  try {
    const payload = await adapter.load();
    const itemCount =
      (payload.matches?.length ?? 0) +
      (payload.tournaments?.length ?? 0) +
      (payload.players?.length ?? 0);
    const warnings = payload.warnings?.filter(Boolean);

    return {
      health: {
        id: adapter.id,
        name: adapter.name,
        homepage: adapter.homepage,
        status: itemCount > 0 && !warnings?.length ? "ok" : "degraded",
        itemCount,
        latencyMs: Date.now() - startedAt,
        fetchedAt,
        revalidateSeconds: adapter.revalidateSeconds,
        warnings: warnings?.length ? warnings : undefined,
      },
      payload,
    };
  } catch (error) {
    return {
      health: {
        id: adapter.id,
        name: adapter.name,
        homepage: adapter.homepage,
        status: "error",
        itemCount: 0,
        latencyMs: Date.now() - startedAt,
        fetchedAt,
        revalidateSeconds: adapter.revalidateSeconds,
        error: errorMessage(error),
      },
      payload: {},
    };
  }
}

/**
 * Tüm kaynaklardan birleşik veri setini üretir.
 * Hata durumunda bile döner (boş veya son başarılı veri).
 */
export async function fetchAggregatedEsportsData(): Promise<UnifiedEsportsData> {
  const runs = await Promise.all(ADAPTERS.map(runAdapter));

  const sources = runs.map((run) => run.health);
  const payloads = runs.map((run) => run.payload);

  const matches = mergeMatches(payloads.flatMap((payload) => payload.matches ?? []));
  const tournaments = buildTournaments(matches);
  const teams = buildTeams(matches);
  const mergedPlayers = mergePlayers(
    payloads.flatMap((payload) => payload.players ?? []),
  );

  /* Profil fotoğrafları Liquipedia'dan; yalnız tabloda görünen satırlar için. */
  const photos = await resolvePlayerPhotos(
    mergedPlayers.slice(0, 24).map((player) => player.ign),
  );
  const players = mergedPlayers.map((player) => {
    const photoUrl = photos.get(
      player.ign.trim().replace(/\s+/g, " ").toLowerCase(),
    );

    return photoUrl && photoUrl !== player.photoUrl
      ? { ...player, photoUrl }
      : player;
  });
  const agents = aggregateAgentPicks(players);
  const mergedMatchCount = matches.filter((match) => match.sources.length > 1).length;
  const generatedAt = new Date().toISOString();

  // Hiç veri yoksa son başarılı veri gösterilir (uydurma veri değil).
  if (matches.length === 0 && players.length === 0) {
    if (lastGood) {
      return { ...lastGood, sources, generatedAt, stale: true };
    }

    return {
      matches: [],
      tournaments: [],
      teams: [],
      players: [],
      agents: [],
      sources,
      generatedAt,
      stale: false,
      mergedMatchCount: 0,
    };
  }

  const data: UnifiedEsportsData = {
    matches,
    tournaments,
    teams,
    players,
    agents,
    sources,
    generatedAt,
    stale: false,
    mergedMatchCount,
  };

  lastGood = data;
  return data;
}
