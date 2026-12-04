/**
 * Normalizasyon yardımcıları: kaynakların ham HTML/metin çıktısını ortak
 * alanlara çevirir. Tüm tarihler ISO (UTC) olarak tutulur; görünen etiketler
 * `Europe/Istanbul` saat diliminde üretilir.
 */

import type { SeriesFormat, UnifiedTeam } from "@/types/esports";

/** Sitedeki tüm saat etiketleri bu dilimde gösterilir. */
export const ISTANBUL_TIME_ZONE = "Europe/Istanbul";

/**
 * vlr.gg zamanları sayfada Orta Avrupa saatiyle (UTC+1) basar; saat bilgisi
 * yalnızca "5:00 PM" olarak geldiği için bu ofsetle UTC'ye çevrilir. Kesin
 * zaman Liquipedia'dan geldiğinde birleştirmede o tercih edilir.
 */
export const VLR_CLOCK_OFFSET_MINUTES = 60;

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  lsquo: "‘",
  rsquo: "’",
  ldquo: "“",
  rdquo: "”",
  middot: "·",
  times: "×",
  bull: "•",
};

function safeCodePoint(code: number, fallback: string): string {
  if (!Number.isFinite(code) || code < 0 || code > 0x10ffff) return fallback;
  try {
    return String.fromCodePoint(code);
  } catch {
    return fallback;
  }
}

/** HTML varlıklarını çözer (`&amp;`, `&#8211;`, `&ndash;` …). */
export function decodeEntities(input: string): string {
  return input
    .replace(/&#x([0-9a-fA-F]+);/g, (match, hex: string) =>
      safeCodePoint(Number.parseInt(hex, 16), match),
    )
    .replace(/&#(\d+);/g, (match, decimal: string) =>
      safeCodePoint(Number.parseInt(decimal, 10), match),
    )
    .replace(/&([a-zA-Z]+);/g, (match, name: string) => {
      return NAMED_ENTITIES[name.toLowerCase()] ?? match;
    });
}

/** Etiketleri boşluğa çevirir (kelimeler birbirine yapışmasın). */
export function stripTags(html: string): string {
  return html.replace(/<[^>]*>/g, " ");
}

/** Etiketleri siler, varlıkları çözer, boşlukları tekilleştirir. */
export function cleanText(html: string): string {
  return decodeEntities(stripTags(html)).replace(/\s+/g, " ").trim();
}

const TURKISH_ASCII: Record<string, string> = {
  ç: "c",
  Ç: "c",
  ğ: "g",
  Ğ: "g",
  ı: "i",
  İ: "i",
  ö: "o",
  Ö: "o",
  ş: "s",
  Ş: "s",
  ü: "u",
  Ü: "u",
};

/** Eşleştirme anahtarı: küçük harf, aksansız, tireli. */
export function slugify(value: string): string {
  const ascii = value
    .replace(/[çÇğĞıİöÖşŞüÜ]/g, (char) => TURKISH_ASCII[char] ?? char)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "");

  return ascii
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/**
 * Kaynak kısa etiket vermiyorsa isimden okunur bir kısaltma türetir:
 * "Eintracht Frankfurt" → "EF", "Mandatory" → "MAND".
 */
export function shortTag(name: string): string {
  const words = name.split(/\s+/).filter(Boolean);
  const first = words[0];

  if (!first) return "TBD";
  if (words.length === 1) {
    const ascii = first.replace(/[^A-Za-z0-9]/g, "");
    return (ascii.slice(0, 4) || "TBD").toUpperCase();
  }

  const initials = words
    .map((word) => word.charAt(0))
    .join("")
    .toUpperCase();

  if (initials.length >= 2 && initials.length <= 4) return initials;

  return words
    .slice(0, 3)
    .map((word) => word.slice(0, 2))
    .join("")
    .toUpperCase();
}

/** Takım nesnesi kurar; kaynak etiket/logo verdiyse onları korur. */
export function toTeam(
  name: string,
  extra: { tag?: string; logoUrl?: string; country?: string } = {},
): UnifiedTeam {
  const clean = cleanText(name) || "Bilinmeyen takım";
  const tag = extra.tag?.trim();

  return {
    id: slugify(clean),
    name: clean,
    tag: tag ? tag.toUpperCase() : shortTag(clean),
    logoUrl: extra.logoUrl,
    country: extra.country?.trim() || undefined,
  };
}

/** "1.68" → 1.68, "—" → 0. */
export function parseNumber(value: string | undefined): number {
  if (!value) return 0;
  const normalized = value.replace(",", ".").replace(/[^0-9.\-]/g, "");
  const parsed = Number.parseFloat(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

/** "75%" → 0.75; yüzde işareti yoksa da 0–1'e göre yorumlar. */
export function parsePercent(value: string | undefined): number {
  if (!value) return 0;
  const raw = parseNumber(value);
  const rate = value.includes("%") ? raw / 100 : raw;
  return Math.min(1, Math.max(0, rate));
}

/** Metinden seri formatını çıkarır: "Group B - Bo3" → "BO3". */
export function parseSeriesFormat(
  text: string | undefined,
): SeriesFormat | undefined {
  if (!text) return undefined;
  const match = /\bbo\s*([135])\b/i.exec(text);
  const size = match?.[1];
  if (size === "1") return "BO1";
  if (size === "3") return "BO3";
  if (size === "5") return "BO5";
  return undefined;
}

/** "killjoy" → "Killjoy"; özel yazımlar korunur. */
const AGENT_DISPLAY_NAMES: Record<string, string> = {
  kayo: "KAY/O",
  "kay-o": "KAY/O",
  "kay/o": "KAY/O",
};

const AGENT_ROLE_BY_NAME: Record<string, string> = {
  astra: "Controller",
  breach: "Initiator",
  brimstone: "Controller",
  chamber: "Sentinel",
  clove: "Controller",
  cypher: "Sentinel",
  deadlock: "Sentinel",
  fade: "Initiator",
  gekko: "Initiator",
  harbor: "Controller",
  iso: "Duelist",
  jett: "Duelist",
  "kay/o": "Initiator",
  kayo: "Initiator",
  killjoy: "Sentinel",
  neon: "Duelist",
  omen: "Controller",
  phoenix: "Duelist",
  raze: "Duelist",
  reyna: "Duelist",
  sage: "Sentinel",
  skye: "Initiator",
  sova: "Initiator",
  tejo: "Initiator",
  viper: "Controller",
  vyse: "Sentinel",
  waylay: "Duelist",
  yoru: "Duelist",
};

/** Ajan slug'ını görünen isme çevirir. */
export function agentDisplayName(slug: string): string {
  const key = slug.trim().toLowerCase();
  const known = AGENT_DISPLAY_NAMES[key];
  if (known) return known;
  return key.charAt(0).toUpperCase() + key.slice(1);
}

/** Ajanın rolü (Valorant'ın sabit rol dağılımı). */
export function roleOf(agent: string | undefined): string | undefined {
  if (!agent) return undefined;
  return AGENT_ROLE_BY_NAME[agent.trim().toLowerCase()];
}

/* -------------------------------------------------------------------------- */
/* Tarih / saat                                                               */
/* -------------------------------------------------------------------------- */

const DAY_FORMAT = new Intl.DateTimeFormat("tr-TR", {
  timeZone: ISTANBUL_TIME_ZONE,
  day: "numeric",
  month: "short",
});

const CLOCK_FORMAT = new Intl.DateTimeFormat("tr-TR", {
  timeZone: ISTANBUL_TIME_ZONE,
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const DAY_KEY_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: ISTANBUL_TIME_ZONE,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

const MONTHS = [
  "january",
  "february",
  "march",
  "april",
  "may",
  "june",
  "july",
  "august",
  "september",
  "october",
  "november",
  "december",
];

function toDate(iso: string): Date | undefined {
  const date = new Date(iso);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

/** "3 Ara" */
export function formatDay(iso: string): string {
  const date = toDate(iso);
  return date ? DAY_FORMAT.format(date) : "—";
}

/** "18:00" */
export function formatClock(iso: string): string {
  const date = toDate(iso);
  return date ? CLOCK_FORMAT.format(date) : "—";
}

/** İstanbul takvim günü: "2026-12-03" */
export function dayKey(iso: string): string {
  const date = toDate(iso);
  return date ? DAY_KEY_FORMAT.format(date) : "";
}

/**
 * Yaklaşan maçlar için okunur etiket: "Bugün 18:00", "Yarın 20:30",
 * "5 Ara 17:00". Sunucuda üretildiği için istemci/sunucu saati çakışmaz.
 */
export function relativeTimeLabel(iso: string, now = Date.now()): string {
  const date = toDate(iso);
  if (!date) return "Saat yok";

  const today = DAY_KEY_FORMAT.format(new Date(now));
  const tomorrow = DAY_KEY_FORMAT.format(new Date(now + 86_400_000));
  const targetDay = DAY_KEY_FORMAT.format(date);
  const clock = CLOCK_FORMAT.format(date);

  if (targetDay === today) return `Bugün ${clock}`;
  if (targetDay === tomorrow) return `Yarın ${clock}`;
  return `${DAY_FORMAT.format(date)} ${clock}`;
}

/**
 * vlr.gg tarih başlığını çözer: "Thu, December 3, 2026 Today".
 */
export function parseVlrDate(
  label: string,
): { year: number; month: number; day: number } | undefined {
  const match = /([A-Za-z]+)\s+(\d{1,2}),\s+(\d{4})/.exec(label);
  if (!match) return undefined;

  const monthName = (match[1] ?? "").toLowerCase();
  const month = MONTHS.indexOf(monthName) + 1;
  const day = Number(match[2]);
  const year = Number(match[3]);

  if (month < 1 || !Number.isFinite(day) || !Number.isFinite(year)) {
    return undefined;
  }

  return { year, month, day };
}

/** "5:00 PM" → 17:00 */
export function parseVlrClock(
  text: string,
): { hour: number; minute: number } | undefined {
  const match = /(\d{1,2}):(\d{2})\s*(AM|PM)?/i.exec(text);
  if (!match) return undefined;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const meridiem = match[3]?.toUpperCase();

  if (!Number.isFinite(hour) || !Number.isFinite(minute)) return undefined;

  if (meridiem === "PM" && hour < 12) hour += 12;
  if (meridiem === "AM" && hour === 12) hour = 0;

  return { hour, minute };
}

/** Kaynak saatini (yerel saat + ofset) ISO UTC'ye çevirir. */
export function isoFromClock(
  date: { year: number; month: number; day: number },
  clock: { hour: number; minute: number },
  offsetMinutes: number,
): string {
  const utcMs =
    Date.UTC(date.year, date.month - 1, date.day, clock.hour, clock.minute) -
    offsetMinutes * 60_000;

  return new Date(utcMs).toISOString();
}

/** Yinelenenleri atar, sırayı korur. */
export function unique<T>(values: T[]): T[] {
  return [...new Set(values)];
}
