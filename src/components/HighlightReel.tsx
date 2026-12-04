import type { HighlightVideo } from "@/services/highlights";
import {
  youtubeEmbedUrl,
  youtubeSearchUrl,
  youtubeWatchUrl,
} from "@/services/highlights";
import { EmptyNote } from "./Panel";

/**
 * Maç tekrarı / önemli an videoları.
 *
 * Video kimlikleri YouTube aramasından gelir; kodda üretilmez. İlk video
 * gömülü oynatıcıda açılır, kalanlar liste hâlinde YouTube'a gider. Arama
 * başarısız olursa yalnızca arama bağlantısı gösterilir.
 */
export function HighlightReel({
  videos,
  query,
  emptyNote,
}: {
  videos: HighlightVideo[];
  query: string;
  emptyNote: string;
}) {
  const [featured, ...rest] = videos;
  const searchUrl = youtubeSearchUrl(query);

  return (
    <div className="px-2.5 pb-2.5">
      {featured ? (
        <div className="overflow-hidden rounded-lg border border-white/[0.08] bg-black">
          <div className="relative aspect-video w-full">
            <iframe
              src={youtubeEmbedUrl(featured.id)}
              title={featured.title}
              loading="lazy"
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="h-full w-full"
            />
          </div>
          <div className="flex items-start justify-between gap-3 px-3 py-2.5">
            <div className="min-w-0">
              <a
                href={youtubeWatchUrl(featured.id)}
                target="_blank"
                rel="noreferrer"
                title="Videoyu YouTube'da aç"
                className="line-clamp-2 text-[12px] font-medium leading-snug text-white/85 transition hover:text-white"
              >
                {featured.title}
              </a>
              <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px] text-white/35">
                {featured.channel && <span>{featured.channel}</span>}
                {featured.durationLabel && (
                  <>
                    <span className="text-white/20">·</span>
                    <span className="num">{featured.durationLabel}</span>
                  </>
                )}
                <span className="text-white/20">·</span>
                <span
                  title="Süre ve başlığa göre sınıflandırıldı"
                  className="uppercase tracking-[0.14em]"
                >
                  {featured.fullMatch ? "Tam maç" : "Özet"}
                </span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <EmptyNote>{emptyNote}</EmptyNote>
      )}

      {rest.length > 0 && (
        <ul className="mt-2 space-y-0.5">
          {rest.map((video) => (
            <li key={video.id}>
              <a
                href={youtubeWatchUrl(video.id)}
                target="_blank"
                rel="noreferrer"
                title={`${video.title} — YouTube'da aç`}
                className="flex items-start gap-2.5 rounded-lg px-2 py-2 transition hover:bg-white/[0.04]"
              >
                <span className="mt-0.5 grid h-6 w-9 shrink-0 place-items-center overflow-hidden rounded border border-white/[0.1] bg-white/[0.05]">
                  {/* Küçük resim YouTube'un kendi sunucusundan gelir. */}
                  <img
                    src={`https://i.ytimg.com/vi/${video.id}/default.jpg`}
                    alt=""
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="line-clamp-2 text-[11.5px] leading-snug text-white/75">
                    {video.title}
                  </span>
                  <span className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[9.5px] uppercase tracking-[0.12em] text-white/30">
                    {video.fullMatch ? "Tam maç" : "Özet"}
                    {video.durationLabel && (
                      <>
                        <span className="text-white/15">·</span>
                        <span className="num">{video.durationLabel}</span>
                      </>
                    )}
                    {video.channel && (
                      <>
                        <span className="text-white/15">·</span>
                        <span className="normal-case tracking-normal">{video.channel}</span>
                      </>
                    )}
                  </span>
                </span>
              </a>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] px-1 pt-2">
        <p className="purpose">
          Videolar YouTube aramasından gelir; başlık/süreye göre &quot;tam
          maç&quot; veya &quot;özet&quot; olarak etiketlenir.
        </p>
        <a
          href={searchUrl}
          target="_blank"
          rel="noreferrer"
          title="YouTube'da bu maç için arama yap"
          className="shrink-0 text-[11px] font-semibold text-white/45 transition hover:text-white"
        >
          YouTube&apos;da ara →
        </a>
      </div>
    </div>
  );
}
