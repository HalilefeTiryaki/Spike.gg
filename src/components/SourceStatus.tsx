import type { SourceHealth } from "@/types/esports";
import { generatedAtLabel } from "@/lib/view";

const STATUS_TEXT: Record<SourceHealth["status"], string> = {
  ok: "Yanıt verdi",
  degraded: "Kısmi",
  error: "Hata",
  disabled: "Kapalı",
};

const STATUS_DOT: Record<SourceHealth["status"], string> = {
  ok: "bg-win",
  degraded: "bg-white/40",
  error: "bg-accent",
  disabled: "bg-white/15",
};

/**
 * Kaynak sağlığı: hangi kaynak yanıt verdi, kaç kayıt geldi, ne kadar sürdü.
 * Toplayıcının şeffaflık katmanı — hata olsa bile sayfa neden boş, burada yazar.
 */
export function SourceStatus({
  sources,
  generatedAt,
  stale,
  mergedMatchCount,
  refreshSeconds,
}: {
  sources: SourceHealth[];
  generatedAt: string;
  stale: boolean;
  mergedMatchCount: number;
  refreshSeconds: number;
}) {
  return (
    <>
      <ul className="space-y-0.5">
        {sources.map((source) => {
          const detail = [source.error, ...(source.warnings ?? [])]
            .filter(Boolean)
            .join(" · ");

          return (
            <li key={source.id} className="rounded-lg px-3 py-2.5">
              <div className="flex items-center gap-2.5">
                <span
                  title={STATUS_TEXT[source.status]}
                  className={`h-1.5 w-1.5 shrink-0 rounded-full ${STATUS_DOT[source.status]}`}
                />
                <a
                  href={source.homepage}
                  target="_blank"
                  rel="noreferrer"
                  title={`${source.name} ana sayfasını aç`}
                  className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-white/80 transition hover:text-white"
                >
                  {source.name}
                </a>
                <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
                  {STATUS_TEXT[source.status]}
                </span>
                <span
                  title="Bu kaynaktan gelen kayıt sayısı"
                  className="num w-[68px] shrink-0 text-right text-[10.5px] text-white/40"
                >
                  {source.status === "disabled" ? "—" : `${source.itemCount} kayıt`}
                </span>
                <span
                  title="İsteğin süresi"
                  className="num w-[52px] shrink-0 text-right text-[10.5px] text-white/30"
                >
                  {source.status === "disabled" ? "—" : `${source.latencyMs} ms`}
                </span>
              </div>

              {detail && (
                <p
                  title={detail}
                  className="mt-1 truncate pl-4 text-[10.5px] text-white/35"
                >
                  {detail}
                </p>
              )}
            </li>
          );
        })}
      </ul>

      <p className="purpose mt-1.5 border-t border-white/[0.08] px-3 pt-2.5">
        {stale
          ? "Kaynaklara şu an ulaşılamıyor — son başarılı veri gösteriliyor. "
          : ""}
        Veri {generatedAtLabel(generatedAt)} itibarıyla toplandı;{" "}
        {mergedMatchCount} maç birden fazla kaynaktan birleştirildi. Sayfa her{" "}
        {Math.round(refreshSeconds / 60)} dakikada bir yenilenir.
      </p>
    </>
  );
}
