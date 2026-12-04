import Link from "next/link";
import { GridSchedule } from "@/components/GridSchedule";
import { Header } from "@/components/Header";
import { Leaderboard } from "@/components/Leaderboard";
import { MatchCard } from "@/components/MatchCard";
import { AgentMetaList } from "@/components/MetaLists";
import { EmptyNote, Panel } from "@/components/Panel";
import { ScoreRibbon } from "@/components/ScoreRibbon";
import { SourceStatus } from "@/components/SourceStatus";
import { TournamentList } from "@/components/TournamentList";
import { TeamList } from "@/components/TeamList";
import { TournamentSpotlight } from "@/components/TournamentSpotlight";
import {
  generatedAtLabel,
  toMatchView,
  toPlayerRow,
  toTeamSummary,
  toTournamentView,
} from "@/lib/view";
import {
  AGGREGATOR_REVALIDATE_SECONDS,
  fetchAggregatedEsportsData,
} from "@/services/aggregator";

/**
 * Ana sayfa: veri statik dosyalardan değil, toplayıcı servisinden gelir.
 * Sunucu bileşeni olarak çalışır; sayfa `revalidate` ile ISR kullanır.
 */
export const revalidate = 120;

export default async function HomePage() {
  const data = await fetchAggregatedEsportsData();

  const matches = data.matches.map((match) => toMatchView(match));
  const live = matches.filter((match) => match.status === "LIVE");
  const upcoming = matches
    .filter((match) => match.status === "UPCOMING")
    .slice(0, 6);
  const completed = matches
    .filter((match) => match.status === "COMPLETED")
    .slice(0, 5);
  const featured = live[0] ?? upcoming[0] ?? completed[0];

  const players = data.players.slice(0, 8).map(toPlayerRow);
  const tournaments = data.tournaments.map(toTournamentView);
  const teams = data.teams.map(toTeamSummary);
  const spotlight = tournaments[0];

  /* GRID adaptörünün katkısı: aynı birleşik veri setinden kaynağa göre süzülür. */
  const gridMatches = matches.filter((match) =>
    match.sources.includes("grid"),
  );
  const gridUpcoming = gridMatches
    .filter((match) => match.status === "UPCOMING")
    .slice(0, 4);
  const gridCompleted = gridMatches
    .filter((match) => match.status === "COMPLETED")
    .slice(0, 4);
  const gridTournaments = tournaments
    .filter((tournament) => tournament.sources.includes("grid"))
    .slice(0, 4);
  const gridHealth = data.sources.find((source) => source.id === "grid");
  const agents = data.agents.slice(0, 5);
  const hasAnyData = matches.length > 0 || players.length > 0;

  return (
    <div className="min-h-screen">
      <Header liveCount={live.length} active="/" />

      <main className="shell py-6 lg:py-8">
        {featured && <ScoreRibbon match={featured} />}

        {data.stale && (
          <div className="card card-live mt-4 flex items-start gap-3 px-4 py-3">
            <span className="mt-1 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />
            <p className="text-[11.5px] leading-relaxed text-white/55">
              Kaynaklara şu an ulaşılamıyor; son başarılı veri gösteriliyor.
              Sayfa yenilendikçe otomatik olarak tekrar denenecek.
            </p>
          </div>
        )}

        {!hasAnyData && (
          <div className="card mt-4 p-5">
            <h2 className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-white">
              Kaynaklardan veri alınamadı
            </h2>
            <p className="purpose mt-1.5">
              vlr.gg ve Liquipedia şu an yanıt vermedi. Aşağıdaki kaynak
              panelinde nedeni yazıyor; sayfa her{" "}
              {Math.round(AGGREGATOR_REVALIDATE_SECONDS / 60)} dakikada bir
              otomatik yeniden deneyecek.
            </p>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[330px_minmax(0,1fr)] xl:grid-cols-[330px_minmax(0,1fr)_350px]">
          {/* Sol: maç merkezi */}
          <div className="space-y-5">
            <Panel
              title="Canlı"
              count={live.length}
              aside="Skor"
              purpose="Şu an oynanan maçlar — kaynaktan canlı çekilen seri skoru."
            >
              {live.length > 0 ? (
                <div className="space-y-2">
                  {live.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              ) : (
                <EmptyNote>
                  Şu anda canlı maç yok. Sıradaki maçlar aşağıda.
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="Sıradaki"
              count={upcoming.length}
              aside="Takvim"
              purpose="Başlaması yakın maçlar — saat ve format kaynakta varsa gösterilir."
            >
              {upcoming.length > 0 ? (
                <div className="space-y-2">
                  {upcoming.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              ) : (
                <EmptyNote>Kaynaklarda yaklaşan maç bulunamadı.</EmptyNote>
              )}
            </Panel>

            <Panel
              title="Tamamlanan"
              count={completed.length}
              aside="Arşiv"
              purpose="Oynanmış maçlar — takımların son formunu görmek için."
            >
              {completed.length > 0 ? (
                <div className="space-y-2">
                  {completed.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              ) : (
                <EmptyNote>Sonuç kaynağından maç alınamadı.</EmptyNote>
              )}
            </Panel>
          </div>

          {/* Orta: turnuvadaki durum */}
          <div className="space-y-5">
            {spotlight && <TournamentSpotlight tournament={spotlight} />}

            <Panel
              title="Turnuvalar"
              count={tournaments.length}
              aside="Toplanan"
              purpose="Maçlardan kurulan turnuva listesi — hangi turnuvada kaç maç var."
            >
              {tournaments.length > 0 ? (
                <TournamentList tournaments={tournaments.slice(0, 8)} />
              ) : (
                <EmptyNote>
                  Turnuva listesi maçlardan üretilir; maç verisi gelince
                  dolacak.
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="Takımlar"
              count={teams.length}
              aside="Maçtan"
              purpose="Toplanan maçlardan sayılan takım özetleri — maç, galibiyet/mağlubiyet ve kazanma oranı."
            >
              {teams.length > 0 ? (
                <TeamList teams={teams.slice(0, 8)} />
              ) : (
                <EmptyNote>
                  Takım özeti maçlardan üretilir; maç verisi gelince dolacak.
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="GRID akışı"
              count={gridMatches.length}
              aside="GraphQL"
              purpose="GRID Central Data'dan gelen yaklaşan ve tamamlanan Valorant serileri ile turnuvalar — diğer panellerle aynı veri setine katılır."
            >
              <GridSchedule
                upcoming={gridUpcoming}
                completed={gridCompleted}
                tournaments={gridTournaments}
                health={gridHealth}
              />
            </Panel>
          </div>

          {/* Sağ: oyuncu ve ajan */}
          <div className="space-y-5 lg:col-span-2 xl:col-span-1">
            <Panel
              title="En iyi oyuncular"
              count={players.length}
              aside="Rating"
              purpose="Kaynağın dönem istatistikleri — rating sıralaması."
            >
              {players.length > 0 ? (
                <Leaderboard rows={players} />
              ) : (
                <EmptyNote>
                  Oyuncu istatistikleri kaynağından veri alınamadı.
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="Ajan meta"
              count={agents.length}
              aside="Seçim payı"
              purpose="İstatistik satırlarındaki ajan seçim payı ortalaması."
            >
              {agents.length > 0 ? (
                <AgentMetaList agents={agents} />
              ) : (
                <EmptyNote>
                  Ajan meta, oyuncu istatistik satırlarından üretilir.
                </EmptyNote>
              )}
            </Panel>
          </div>
        </div>

        {/* Toplayıcı şeffaflığı */}
        <section id="kaynaklar" className="mt-5 scroll-mt-24">
          <Panel
            title="Veri kaynakları"
            count={data.sources.length}
            aside="Toplayıcı"
            purpose="Hangi kaynak yanıt verdi, kaç kayıt geldi, ne kadar sürdü ve ne zaman yenilendi."
          >
            <SourceStatus
              sources={data.sources}
              generatedAt={data.generatedAt}
              stale={data.stale}
              mergedMatchCount={data.mergedMatchCount}
              refreshSeconds={AGGREGATOR_REVALIDATE_SECONDS}
            />
          </Panel>
        </section>
      </main>

      <footer className="mt-10 border-t border-white/[0.08] py-7">
        <div className="shell flex flex-wrap items-baseline justify-between gap-3">
          <p className="text-[11px] leading-relaxed text-white/35">
            SPIKE.gg — maç, turnuva ve oyuncu verisi vlr.gg, Liquipedia ve
            GRID&apos;den toplanır; kaynak yanıt vermezse son başarılı veri
            gösterilir.
          </p>
          <p className="flex flex-wrap items-center gap-2 text-[11px] text-white/25">
            <span>Son toplama {generatedAtLabel(data.generatedAt)}</span>
            <span className="text-white/15">·</span>
            <Link
              href="/bracket"
              title="Örnek playoff bracket yerleşimi (demo veri)"
              className="transition hover:text-white/60"
            >
              Örnek bracket
            </Link>
            <span className="text-white/15">·</span>
            <a
              href="/api/esports"
              title="Toplanmış verinin JSON çıktısı"
              className="transition hover:text-white/60"
            >
              JSON API
            </a>
          </p>
        </div>
      </footer>
    </div>
  );
}
