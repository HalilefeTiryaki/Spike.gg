import type { ComputedMetrics, RawPlayerStat } from "./types";

/* -------------------------------------------------------------------------- */
/* Yardımcılar                                                                 */
/* -------------------------------------------------------------------------- */

/** Sıfıra bölme hatasını önleyen bölme. */
export const safeDiv = (numerator: number, denominator: number): number =>
  denominator > 0 ? numerator / denominator : 0;

export const roundTo = (value: number, decimals = 2): number => {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
};

export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/** Daha önce eklenmiş bir `multiKillBonus` alanını güvenli biçimde okur. */
const bonusOf = (raw: RawPlayerStat): number => raw.multiKillBonus ?? 0;

/* -------------------------------------------------------------------------- */
/* Temel metrikler                                                             */
/* -------------------------------------------------------------------------- */

/** ACS'de kill başına verilen sabit puan (Valorant resmi formülü). */
export const KILL_SCORE = 150;

/**
 * ACS çekirdeği: hasar + kill puanı + çoklu kill bonusu.
 * Toplam savaş skoru; raunt sayısına bölününce ACS olur.
 */
export const computeCombatScore = (raw: RawPlayerStat): number =>
  raw.damageDealt + raw.kills * KILL_SCORE + bonusOf(raw);

/** ACS = (hasar + 150 × kill + çoklu kill bonusu) / raunt */
export const computeAcs = (raw: RawPlayerStat): number =>
  safeDiv(computeCombatScore(raw), raw.roundsPlayed);

/** ADR = toplam hasar / raunt */
export const computeAdr = (raw: RawPlayerStat): number =>
  safeDiv(raw.damageDealt, raw.roundsPlayed);

/** KAST% = KAST'a giren raunt / oynanan raunt (0–1) */
export const computeKast = (raw: RawPlayerStat): number =>
  safeDiv(raw.roundsWithKast, raw.roundsPlayed);

/** KD = kill / ölüm */
export const computeKd = (raw: RawPlayerStat): number =>
  safeDiv(raw.kills, raw.deaths);

/** Kill - Death farkı */
export const computeKdDiff = (raw: RawPlayerStat): number =>
  raw.kills - raw.deaths;

/** HS% = kafa vuruşu / toplam vücut vuruşu (0–1) */
export const computeHsPercent = (raw: RawPlayerStat): number => {
  const shots = raw.headshots + raw.bodyshots + raw.legshots;
  return safeDiv(raw.headshots, shots);
};

/** FKPR = first kill / raunt */
export const computeFkpr = (raw: RawPlayerStat): number =>
  safeDiv(raw.firstBloods, raw.roundsPlayed);

/** FK - FD farkı (açılış düellosu dengesi) */
export const computeFkFd = (raw: RawPlayerStat): number =>
  raw.firstBloods - raw.firstDeaths;

/* -------------------------------------------------------------------------- */
/* Rating — bileşik performans puanı                                           */
/* -------------------------------------------------------------------------- */
/**
 * Rating, dört metrik bileşeninin lig ortalamasına göre normalize edilmiş
 * ağırlıklı ortalamasıdır. Ağırlıklar 1.00'a tamamlanır; lig ortalamasında
 * bir oyuncu tam olarak 1.00 üretir, yıldız oyuncular 1.25–1.40 bandına çıkar.
 *
 *   rating = 1 + 0.5 × Σ (ağırlık × (değer − ortalama) / ölçek)
 *
 * Bileşen ağırlıkları: KD %40, KAST %20, ADR %20, ACS %20.
 * Ortalamalar/ölçekler, VCT düzeyindeki maç havuzundan kalibre edilmiştir.
 */
export const RATING_BASELINE = {
  kd: { center: 1.0, scale: 0.35 },
  kast: { center: 0.7, scale: 0.08 },
  adr: { center: 140, scale: 40 },
  acs: { center: 220, scale: 60 },
} as const;

export const RATING_WEIGHTS = {
  kd: 0.4,
  kast: 0.2,
  adr: 0.2,
  acs: 0.2,
} as const;

const normalized = (value: number, baseline: { center: number; scale: number }): number =>
  (value - baseline.center) / baseline.scale;

export const computeRating = (
  metrics: Pick<ComputedMetrics, "kd" | "kast" | "adr" | "acs">,
): number => {
  const spread =
    RATING_WEIGHTS.kd * normalized(metrics.kd, RATING_BASELINE.kd) +
    RATING_WEIGHTS.kast * normalized(metrics.kast, RATING_BASELINE.kast) +
    RATING_WEIGHTS.adr * normalized(metrics.adr, RATING_BASELINE.adr) +
    RATING_WEIGHTS.acs * normalized(metrics.acs, RATING_BASELINE.acs);

  return roundTo(clamp(1 + 0.5 * spread, 0, 3), 2);
};

/** Tüm metrikleri tek geçişte üretir. */
export const computeMetrics = (raw: RawPlayerStat): ComputedMetrics => {
  const acs = computeAcs(raw);
  const adr = computeAdr(raw);
  const kast = computeKast(raw);
  const kd = computeKd(raw);

  return {
    ...raw,
    multiKillBonus: bonusOf(raw),
    acs: roundTo(acs, 1),
    adr: roundTo(adr, 1),
    kast: roundTo(kast, 4),
    kd: roundTo(kd, 2),
    kdDiff: computeKdDiff(raw),
    hsPercent: roundTo(computeHsPercent(raw), 4),
    fkpr: roundTo(computeFkpr(raw), 2),
    fkFd: computeFkFd(raw),
    rating: computeRating({ kd, kast, adr, acs }),
  };
};

