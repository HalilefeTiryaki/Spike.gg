/**
 * Topluluk kaynaklarına yapılan istekler için tek kapı.
 *
 * Neden ayrı bir yardımcı var:
 * - Vercel fonksiyonları kaynağı bekletirse sayfa çökmesin diye kesin zaman
 *   aşımı uygulanır.
 * - vlr.gg `/stats` gibi sayfalar tek adımlı bir çerez yönlendirmesi yapar;
 *   `fetch` çerez saklamadığı için yönlendirme döngüye girer. Burada
 *   `Set-Cookie` okunup tek seferlik yeniden denenir.
 * - Next.js veri önbelleği (`next.revalidate`) ile kaynak en fazla belirlenen
 *   aralıkta bir kez çekilir; kaynak yavaşlasa bile site ayakta kalır.
 */

export interface FetchOptions {
  /** İstek zaman aşımı (ms). */
  timeoutMs?: number;
  /** Next.js veri önbelleği ömrü (saniye). */
  revalidateSeconds?: number;
  accept?: string;
  /** Kaynağın istediği tanıtıcı (Liquipedia gibi kaynaklar şart koşar). */
  userAgent?: string;
  /** Resmî API gibi anahtar isteyen kaynaklar için ek başlıklar. */
  headers?: Record<string, string>;
  /** GraphQL gibi POST isteyen kaynaklar için yöntem ve gövde. */
  method?: "GET" | "POST";
  body?: string;
}

const DEFAULT_USER_AGENT =
  "SPIKEggMVP/0.1 (esports stats aggregator; demo project)";

const MAX_REDIRECTS = 3;

type FetchInit = RequestInit & {
  next?: { revalidate?: number; tags?: string[] };
};

/** Kaynak isteği başarısız olduğunda fırlatılır; mesaj sağlık panelinde görünür. */
export class HttpError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "HttpError";
    this.status = status;
  }
}

function hostOf(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return url;
  }
}

/** Hata mesajını tek satıra indirger. */
export function errorMessage(error: unknown): string {
  if (error instanceof Error) {
    if (error.name === "TimeoutError" || error.name === "AbortError") {
      return "zaman aşımı";
    }
    return error.message;
  }
  return String(error);
}

/** `headers.getSetCookie` eski tip tanımlarında yok; güvenli erişim. */
function setCookies(response: Response): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  return headers.getSetCookie?.() ?? [];
}

/**
 * Sayfayı metin olarak getirir. Yönlendirmede çerez verilirse tek seferlik
 * çerezli istek yapılır; aksi halde `Location` elle izlenir.
 */
export async function fetchText(
  url: string,
  options: FetchOptions = {},
): Promise<string> {
  const {
    timeoutMs = 12_000,
    revalidateSeconds = 120,
    accept,
    userAgent,
    headers: extraHeaders,
    method = "GET",
    body,
  } = options;

  const headers: Record<string, string> = {
    "user-agent": userAgent ?? DEFAULT_USER_AGENT,
    accept:
      accept ??
      "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    "accept-language": "tr-TR,tr;q=0.9,en;q=0.8",
    ...extraHeaders,
  };

  const init: FetchInit = {
    method,
    body,
    headers,
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
    next: { revalidate: revalidateSeconds, tags: ["esports"] },
  };

  let response: Response;

  try {
    response = await fetch(url, init);
  } catch (error) {
    throw new HttpError(`${hostOf(url)}: ${errorMessage(error)}`, 0);
  }

  let cookie = "";

  for (let hop = 0; hop < MAX_REDIRECTS; hop += 1) {
    if (response.status >= 200 && response.status < 300) {
      return response.text();
    }

    if (response.status < 300 || response.status >= 400) {
      throw new HttpError(`${hostOf(url)} HTTP ${response.status}`, response.status);
    }

    const nextCookie = setCookies(response)
      .map((entry) => entry.split(";")[0] ?? "")
      .filter(Boolean)
      .join("; ");

    const location = response.headers.get("location") ?? url;
    const target = new URL(location, response.url || url).toString();

    if (nextCookie) {
      cookie = cookie ? `${cookie}; ${nextCookie}` : nextCookie;
      response = await fetch(target, {
        ...init,
        headers: { ...headers, cookie },
      });
      continue;
    }

    if (target === (response.url || url)) {
      throw new HttpError(
        `${hostOf(url)} yönlendirme döngüsü (çerez yok)`,
        response.status,
      );
    }

    response = await fetch(target, init);
  }

  throw new HttpError(`${hostOf(url)} çok fazla yönlendirme`, 0);
}

/** JSON yanıtı tip güvenli biçimde okur. */
export async function fetchJson<T>(
  url: string,
  options: FetchOptions = {},
): Promise<T> {
  const text = await fetchText(url, {
    ...options,
    accept: options.accept ?? "application/json",
  });

  try {
    return JSON.parse(text) as T;
  } catch {
    throw new HttpError(`${hostOf(url)}: geçersiz JSON yanıtı`, 200);
  }
}
