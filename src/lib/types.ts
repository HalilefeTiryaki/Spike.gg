/**
 * Ham (ingest edilmiş) harita bazlı oyuncu verisi.
 * Tüm sayaçlar harita bazlıdır; seri/turnuva toplamları ham sayaçlar toplanarak üretilir.
 */
export interface RawPlayerStat {
  kills: number;
  deaths: number;
  assists: number;
  /** Verilen toplam hasar (hasar yuvarlama farkları için int) */
  damageDealt: number;
  /** Oynanan raunt sayısı */
  roundsPlayed: number;
  /**
   * KAST'a giren raunt sayısı: oyuncunun kill / assist / survive / trade
   * aldığı rauntlar. Trade tespiti raunt olayları gerektirdiği için bu sayı
   * ingest katmanında hesaplanır; metrik servisi yalnızca böler.
   */
  roundsWithKast: number;
  headshots: number;
  bodyshots: number;
  legshots: number;
  firstBloods: number;
  firstDeaths: number;
  /** Çoklu kill rauntlarından gelen ACS bonusu (2K +50, 3K +100, 4K +200, 5K +300) */
  multiKillBonus?: number;
}

/** Ham veriden türetilen tüm metrikler. */
export interface ComputedMetrics extends Required<RawPlayerStat> {
  /** Kills / Deaths */
  kd: number;
  /** Kill - Death farkı */
  kdDiff: number;
  /** Kafadan vuruş yüzdesi (0–1) */
  hsPercent: number;
  /** Round Assist Survive Trade yüzdesi (0–1) */
  kast: number;
  /** Average Damage per Round */
  adr: number;
  /** Average Combat Score */
  acs: number;
  /** First Kill per Round */
  fkpr: number;
  /** First Kill - First Death farkı */
  fkFd: number;
  /** Bileşik performans puanı; lig ortalaması 1.00 */
  rating: number;
}
