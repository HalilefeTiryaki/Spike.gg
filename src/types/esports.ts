/**
 * Birleşik (unified) espor veri modeli.
 *
 * Her dış kaynak (vlr.gg, Liquipedia, ileride resmî API) kendi ham formatını
 * `SourceAdapter` ile bu tiplere çevirir. Arayüz yalnızca bu tipleri görür;
 * kaynak değiştiğinde ya da resmî API açıldığında yalnızca adaptör eklenir.
 *
 * Kural: alanlar kaynağın gerçekten verdiği bilgiyle doldurulur. Bilinmeyen
 * alan `undefined` kalır — uydurma değer yazılmaz.
 */

/** Veri kaynağı kimlikleri. */
export type EsportsSourceId = "vlr" | "liquipedia" | "official" | "grid";

/** Maç durumu. */
export type MatchStatus = "LIVE" | "UPCOMING" | "COMPLETED" | "CANCELLED";

/** Seri formatı; kaynak format söylemiyorsa boş kalır. */
export type SeriesFormat = "BO1" | "BO3" | "BO5";

/** Seri kazananı: A takımı veya B takımı. */
export type Side = "A" | "B";

/** Turnuva durumu. */
export type TournamentStatus = "UPCOMING" | "ONGOING" | "COMPLETED";

/** Takım — isim her kaynakta var; logo/tag kaynağa göre gelebilir. */
export interface UnifiedTeam {
  /** İsmin slug'ı; iki kaynağı eşlemek için kullanılır. */
  id: string;
  name: string;
  /** Kısa etiket: kaynak veriyorsa onunki, yoksa isimden türetilir. */
  tag: string;
  logoUrl?: string;
  /** Kaynağın verdiği ülke kodu (varsa). */
  country?: string;
}

/**
 * Takım özeti — toplanan maçlardan sayılır: maç, galibiyet, mağlubiyet.
 * Özet uydurulmaz; galibiyet/mağlubiyet yalnızca tamamlanan maçlardan sayılır.
 */
export interface UnifiedTeamSummary {
  id: string;
  name: string;
  tag: string;
  logoUrl?: string;
  matches: number;
  wins: number;
  losses: number;
  /** Veri setindeki en son maçın zamanı (ISO, UTC). */
  lastPlayedAt?: string;
  sources: EsportsSourceId[];
}

/** Turnuva — maçlardan toplanan bilgiyle kurulur. */
export interface UnifiedTournament {
  id: string;
  name: string;
  /** Turnuvanın o anki turu (örn. "Playoffs – Semifinals"). */
  stage?: string;
  logoUrl?: string;
  status: TournamentStatus;
  /** Veri setindeki en erken / en geç maç zamanı (ISO, UTC). */
  startAt?: string;
  endAt?: string;
  /** Kaynağın verdiği ödül havuzu (çoğu topluluk kaynağı vermez). */
  prizePool?: string;
  /** Veri setinde görülen farklı takım sayısı. */
  teamCount: number;
  /** Veri setinde görülen maç sayısı. */
  matchCount: number;
  sources: EsportsSourceId[];
  sourceUrls: string[];
}

/** Maç — tüm kaynakların ortak formatı. */
export interface UnifiedMatch {
  /**
   * Kaynaktan bağımsız kimlik: takım slug'ları + gün.
   * Aynı maç GRID'den veya vlr.gg'den geldiğinde kimlik değişmez; böylece
   * detay bağlantıları kaynak geçici olarak düştüğünde kırılmaz.
   */
  id: string;
  /** Kaynağın kendi maç kimliği (örn. GRID seri id'si) — detay sorgusu için. */
  sourceRefs?: Partial<Record<EsportsSourceId, string>>;
  status: MatchStatus;
  /** Kaynak format söylemiyorsa tanımsız kalır (uydurulmaz). */
  format?: SeriesFormat;
  /** Planlanan başlama zamanı (ISO, UTC). */
  scheduledAt: string;
  teamA: UnifiedTeam;
  teamB: UnifiedTeam;
  scoreA: number;
  scoreB: number;
  winner?: Side;
  /** Oynanan harita / raunt skoru gibi ek bilgi (varsa). */
  detail?: string;
  tournament: {
    id: string;
    name: string;
    stage?: string;
    logoUrl?: string;
    sourceUrl?: string;
  };
  /** Bu maçı doğrulayan kaynaklar (tekilleştirme sonrası birden fazla olabilir). */
  sources: EsportsSourceId[];
  sourceUrls: string[];
  updatedAt: string;
}

/** Ajan seçim payı. */
export interface UnifiedAgentPick {
  name: string;
  /** 0–1 arası seçim payı. */
  pickRate: number;
  role?: string;
  /** Ajan ikonunun adresi (kaynak veriyorsa; kodda ikon çizilmez). */
  iconUrl?: string;
}

/** Oyuncu istatistikleri — kaynak yalnızca verdiği alanları doldurur. */
export interface UnifiedPlayerStats {
  id: string;
  ign: string;
  country?: string;
  team?: UnifiedTeam;
  /** En çok oynadığı ajan (kaynak veriyorsa). */
  agent?: string;
  role?: string;
  maps?: number;
  rounds?: number;
  rating: number;
  acs: number;
  kd: number;
  /** 0–1 arası KAST yüzdesi. */
  kast?: number;
  adr?: number;
  /** 0–1 arası kafadan vuruş yüzdesi. */
  hsPercent?: number;
  agents: UnifiedAgentPick[];
  sources: EsportsSourceId[];
  sourceUrl?: string;
  /** Profil fotoğrafının adresi (kaynak veriyorsa; kodda fotoğraf üretilmez). */
  photoUrl?: string;
}

/** Kaynak sağlık durumu — arayüzde "veri nereden geldi" paneli için. */
export type SourceStatus = "ok" | "degraded" | "error" | "disabled";

export interface SourceHealth {
  id: EsportsSourceId;
  name: string;
  homepage: string;
  status: SourceStatus;
  /** Bu kaynaktan gelen kayıt sayısı (maç + oyuncu). */
  itemCount: number;
  latencyMs: number;
  fetchedAt: string;
  revalidateSeconds: number;
  error?: string;
  warnings?: string[];
}

/** Adaptörün döndürdüğü ham birleşik yük. */
export interface SourcePayload {
  matches?: UnifiedMatch[];
  tournaments?: UnifiedTournament[];
  players?: UnifiedPlayerStats[];
  /** Kısmi hatalar (örn. oyuncu istatistikleri alınamadı). */
  warnings?: string[];
}

/** Tak-çıkar adaptör sözleşmesi. */
export interface SourceAdapter {
  readonly id: EsportsSourceId;
  readonly name: string;
  readonly homepage: string;
  /** Bu kaynağın önbellek ömrü (saniye). */
  readonly revalidateSeconds: number;
  /** Anahtarlar tanımlı mı? Değilse adaptör atlanır. */
  enabled(): boolean;
  load(): Promise<SourcePayload>;
}

/** Birleştirilmiş veri seti — sayfanın ve API'nin tek girdisi. */
export interface UnifiedEsportsData {
  matches: UnifiedMatch[];
  tournaments: UnifiedTournament[];
  teams: UnifiedTeamSummary[];
  players: UnifiedPlayerStats[];
  agents: UnifiedAgentPick[];
  sources: SourceHealth[];
  /** Veri setinin üretildiği an (ISO, UTC). */
  generatedAt: string;
  /** Tüm kaynaklar düştüyse son başarılı veri gösteriliyorsa true. */
  stale: boolean;
  /** Aynı maçı birden fazla kaynak verdiğinde birleştirilen kayıt sayısı. */
  mergedMatchCount: number;
}
