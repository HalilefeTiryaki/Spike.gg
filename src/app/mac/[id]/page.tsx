import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Header } from "@/components/Header";
import { HighlightReel } from "@/components/HighlightReel";
import { MatchCard } from "@/components/MatchCard";
import { EmptyNote, Panel } from "@/components/Panel";
import { ScoreRibbon } from "@/components/ScoreRibbon";
import { findMatch, headToHead, tournamentMatches } from "@/lib/detail";
import { toMatchView } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";
import { loadSeriesDetail } from "@/services/aggregator/series-detail";
import { formatClock, formatDay } from "@/services/aggregator/normalize";
import { matchHighlightQuery, searchHighlightVideos } from "@/services/highlights";

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await fetchAggregatedEsportsData();
  const match = findMatch(data, id);

  if (!match) return { title: "Maç — SPIKE.gg" };

  return {
    title: `${match.teamA.name} – ${match.teamB.name} — SPIKE.gg`,
    description: `${
      match.tournament.name
    } maçı: harita kırılımı, oyuncu istatistikleri, raunt anları (ACE/clutch) ve maç tekrarı videoları.`,
  };
}

const STATUS_LABEL: Record<string, string> = {
  LIVE: "Canlı",
  UPCOMING: "Yaklaşan",
  COMPLETED: "Tamamlandı",
  CANCELLED: "İptal",
};

export default async function MatchDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await fetchAggregatedEsportsData();
  const match = findMatch(data, id);
  if (!match) notFound();

  const view = toMatchView(match);
  const liveCount = data.matches.filter((entry) => entry.status === "LIVE").length;

  /* GRID serileri raunt verisi taşır; diğer kaynaklarda yalnız skor var. */
  const seriesId = match.sourceRefs?.grid;

  const query = matchHighlightQuery({
    teamA: match.teamA.name,
    teamB: match.teamB.name,
    tournament: match.tournament.name,
  });

  const [series, videos] = await Promise.all([
    seriesId
      ? loadSeriesDetail(seriesId, {
          a: match.teamA.name,
          b: match.teamB.name,
        })
      : Promise.resolve(null),
    searchHighlightVideos(query, 5),
  ]);

  const rivals = headToHead(data, match.teamA.id, match.teamB.id)
    .filter((entry) => entry.id !== match.id)
    .slice(0, 5)
    .map(toMatchView);

  const tournamentOthers = tournamentMatches(data, match.tournament.id)
    .filter((entry) => entry.id !== match.id)
    .slice(0, 6)
    .map(toMatchView);

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/maclar" />

      <main className="shell py-6 lg:py-8">
        <div className="flex flex-wrap items-center gap-3 text-[12px] text-white/40">
          <Link href="/maclar" className="transition hover:text-white">
            ← Maçlar
          </Link>
          <span className="text-white/15">·</span>
          <Link
            href={`/turnuvalar/${encodeURIComponent(match.tournament.id)}`}
            title="Turnuva detayı"
            className="max-w-[42ch] truncate transition hover:text-white"
          >
            {match.tournament.name}
          </Link>
          <span className="text-white/15">·</span>
          <span title="Maçın başlama zamanı (İstanbul)">
            {formatDay(match.scheduledAt)} {formatClock(match.scheduledAt)}
          </span>
        </div>

        <div className="mt-3">
          <ScoreRibbon match={view} />
        </div>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <Panel
              title="Maç tekrarı ve önemli anlar"
              count={videos.length}
              aside="YouTube"
              purpose="Bu maç için YouTube aramasında bulunan tam maç tekrarları ve özet/klip videoları; oynatıcı doğrudan burada açılır."
            >
              <HighlightReel
                videos={videos}
                query={query}
                emptyNote="Bu maç için YouTube aramasında video bulunamadı. Aşağıdaki bağlantıdan aramayı kendin açabilirsin."
              />
            </Panel>

            <Panel
              title="Harita kırılımı"
              count={series?.maps.length ?? 0}
              aside="GRID"
              purpose="Oynanan haritalar, raunt skorları ve harita başına toplam kill sayıları — GRID Series State verisinden."
            >
              {series && series.maps.length > 0 ? (
                <ul className="space-y-0.5">
                  {series.maps.map((map) => (
                    <li
                      key={`${map.sequence}-${map.mapName ?? ""}`}
                      className="rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
                    >
                      <div className="flex items-center gap-2">
                        <span className="num w-5 shrink-0 text-[11px] text-white/30">
                          {String(map.sequence).padStart(2, "0")}
                        </span>
                        <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium capitalize text-white/85">
                          {map.mapName ?? "Harita bilinmiyor"}
                        </span>
                        <span
                          title={`${match.teamA.tag} ${map.scoreA} – ${map.scoreB} ${match.teamB.tag}`}
                          className="num shrink-0 text-[13px] text-white"
                        >
                          {map.scoreA}
                          <span className="px-1 text-white/25">–</span>
                          {map.scoreB}
                        </span>
                      </div>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5 pl-7 text-[10.5px] text-white/35">
                        <span>{map.rounds} raunt</span>
                        <span className="text-white/15">·</span>
                        <span title="Haritadaki toplam öldürme">
                          {map.killsA} / {map.killsB} kill
                        </span>
                        {map.winner && (
                          <>
                            <span className="text-white/15">·</span>
                            <span>
                              Kazanan{" "}
                              {map.winner === "A"
                                ? match.teamA.tag
                                : match.teamB.tag}
                            </span>
                          </>
                        )}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyNote>
                  Harita kırılımı yalnızca GRID bağlantılı maçlarda bulunur; bu
                  maçın kaynağı harita skoru vermiyor.
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="Clutch ve raunt anları"
              count={series?.moments.length ?? 0}
              aside="Raunt"
              purpose="Raunt verisinden türetilen anlar: ACE (5 kill), clutch (takım arkadaşları düşmüşken raundu kapatan oyuncu), 4K, maç puanı kurtarma, uzatma ve pistol rauntları."
            >
              {series && series.moments.length > 0 ? (
                <ul className="space-y-0.5">
                  {series.moments.map((moment, index) => {
                    const teamTag =
                      moment.team === "A"
                        ? match.teamA.tag
                        : moment.team === "B"
                          ? match.teamB.tag
                          : undefined;
                    const highlight =
                      moment.kind === "ACE" || moment.kind === "CLUTCH";

                    return (
                      <li
                        key={`${moment.kind}-${moment.round}-${index}`}
                        className="flex items-start gap-2.5 rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
                      >
                        <span
                          className={`mt-[1px] shrink-0 rounded px-1.5 py-[2px] text-[9px] font-bold uppercase tracking-[0.12em] ${
                            highlight
                              ? "bg-accent/15 text-accent"
                              : "bg-white/[0.06] text-white/50"
                          }`}
                        >
                          {moment.label}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[12px] leading-snug text-white/80">
                            {moment.summary}
                          </span>
                          <span className="mt-0.5 block text-[10px] uppercase tracking-[0.12em] text-white/30">
                            {[moment.mapName, `Raunt ${moment.round}`, teamTag]
                              .filter(Boolean)
                              .join(" · ")}
                          </span>
                        </span>
                      </li>
                    );
                  })}
                </ul>
              ) : (
                <EmptyNote>
                  {series
                    ? "Bu seride ACE, clutch veya maç puanı kurtarma kaydı yok."
                    : "Raunt bazlı anlar yalnızca GRID verisi olan maçlarda türetilir."}
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="Oyuncu istatistikleri"
              count={series?.players.length ?? 0}
              aside="K/D"
              purpose="Seri boyunca her oyuncunun öldürme/ölme toplamı ve oranı — GRID raunt verisinin toplanmasıyla."
            >
              {series && series.players.length > 0 ? (
                <ul className="space-y-0.5">
                  {series.players.map((player) => (
                    <li
                      key={`${player.team}-${player.name}`}
                      title={`${player.name}: ${player.kills} kill / ${player.deaths} ölüm`}
                      className="flex items-center gap-2 rounded-lg px-3 py-1.5 transition hover:bg-white/[0.04]"
                    >
                      <span className="w-8 shrink-0 text-[9px] font-semibold uppercase tracking-[0.12em] text-white/30">
                        {player.team === "A" ? match.teamA.tag : match.teamB.tag}
                      </span>
                      <span className="min-w-0 flex-1 truncate text-[12px] text-white/85">
                        {player.name}
                      </span>
                      <span className="num w-16 shrink-0 text-right text-[11px] text-white/50">
                        {player.kills} / {player.deaths}
                      </span>
                      <span className="num w-10 shrink-0 text-right text-[12px] text-white/80">
                        {player.kd.toFixed(2)}
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyNote>
                  Oyuncu bazlı maç istatistikleri GRID verisi geldiğinde dolar.
                </EmptyNote>
              )}
            </Panel>
          </div>

          <div className="space-y-5">
            <Panel
              title="Aralarındaki maçlar"
              count={rivals.length}
              aside="Karşılaşma"
              purpose="İki takımın veri setindeki diğer karşılaşmaları — form ve eşleşme geçmişini buradan oku."
            >
              {rivals.length > 0 ? (
                <div className="space-y-2">
                  {rivals.map((rival) => (
                    <MatchCard key={rival.id} match={rival} />
                  ))}
                </div>
              ) : (
                <EmptyNote>
                  Bu iki takım arasında başka maç veri setinde yok.
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="Turnuvadaki diğer maçlar"
              count={tournamentOthers.length}
              aside={STATUS_LABEL[match.status] ?? "Maç"}
              purpose="Aynı turnuvadan diğer maçlar — bracket bağlamını görmek için."
            >
              {tournamentOthers.length > 0 ? (
                <div className="space-y-2">
                  {tournamentOthers.map((other) => (
                    <MatchCard key={other.id} match={other} />
                  ))}
                </div>
              ) : (
                <EmptyNote>Bu turnuvada başka maç bulunmuyor.</EmptyNote>
              )}
            </Panel>

            <Panel
              title="Veri"
              count={match.sources.length}
              aside="Kaynak"
              purpose="Bu maçı hangi kaynaklar doğruladı ve nereden okunabilir; raunt verisi GRID'den gelir."
            >
              <div className="px-3 pb-2 pt-1">
                <p className="text-[11.5px] leading-relaxed text-white/45">
                  Kaynak:{" "}
                  <span className="text-white/75">{view.sourceLabel}</span>
                  {match.format ? ` · ${match.format}` : ""}
                  {match.tournament.stage ? ` · ${match.tournament.stage}` : ""}
                </p>
                {match.detail && (
                  <p className="mt-1 text-[11.5px] text-white/40">
                    {match.detail}
                  </p>
                )}
                <div className="mt-2.5 flex flex-wrap gap-2">
                  {match.sourceUrls.map((url) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      title="Maçı kaynağında aç"
                      className="ghost-button transition hover:border-white/25 hover:text-white"
                    >
                      Kaynakta aç →
                    </a>
                  ))}
                  <a
                    href="https://grid.gg/"
                    target="_blank"
                    rel="noreferrer"
                    title="Raunt verisinin kaynağı: GRID"
                    className="ghost-button transition hover:border-white/25 hover:text-white"
                  >
                    GRID
                  </a>
                </div>
              </div>
            </Panel>
          </div>
        </div>
      </main>
    </div>
  );
}
