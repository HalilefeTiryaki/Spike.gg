import type { ReactNode } from "react";
import { AgentMetaList, MapMetaList } from "@/components/MetaLists";
import { Header } from "@/components/Header";
import { Leaderboard, type LeaderboardRow } from "@/components/Leaderboard";
import { MatchCard } from "@/components/MatchCard";
import { NewsFeed } from "@/components/NewsFeed";
import { ScoreRibbon } from "@/components/ScoreRibbon";
import { TournamentSpotlight } from "@/components/TournamentSpotlight";
import {
  AGENT_META,
  COMPLETED_MATCHES,
  LEADERBOARD_SEED,
  LIVE_MATCHES,
  MAP_META,
  UPCOMING_MATCHES,
} from "@/lib/mock-data";
import { computeMetrics } from "@/lib/metrics";

/** Liderlik tablosu: ham sayaçlardan metrikler hesaplanır, rating'e göre sıralanır. */
const leaderboard: LeaderboardRow[] = LEADERBOARD_SEED.map((seed) => ({
  ign: seed.ign,
  team: seed.team,
  agent: seed.agent,
  role: seed.role,
  metrics: computeMetrics(seed.stats),
})).sort((a, b) => b.metrics.rating - a.metrics.rating);

/**
 * Panel: her bölüm başlığın altında tek satırlık `purpose` taşır — bölümün
 * ne işe yaradığı görünür, kullanıcı boş bakmaz.
 */
function Panel({
  title,
  count,
  aside,
  purpose,
  children,
}: {
  title: string;
  count?: number;
  aside?: string;
  purpose: string;
  children: ReactNode;
}) {
  return (
    <section className="card">
      <header className="card-head">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-white">
              {title}
            </h2>
            {typeof count === "number" && (
              <span
                title={`${count} kayıt`}
                className="num text-[11px] text-white/35"
              >
                {count}
              </span>
            )}
          </div>
          <p className="purpose mt-1">{purpose}</p>
        </div>
        {aside && <span className="eyebrow shrink-0">{aside}</span>}
      </header>
      <div className="px-2.5 pb-2.5">{children}</div>
    </section>
  );
}

export default function HomePage() {
  const featured = LIVE_MATCHES[0];

  return (
    <div className="min-h-screen">
      <Header liveCount={LIVE_MATCHES.length} />

      <main className="shell py-6 lg:py-8">
        {featured && <ScoreRibbon match={featured} />}

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[330px_minmax(0,1fr)] xl:grid-cols-[330px_minmax(0,1fr)_350px]">
          {/* Sol: maç merkezi */}
          <div className="space-y-5">
            <Panel
              title="Canlı"
              count={LIVE_MATCHES.length}
              aside="Skor"
              purpose="Şu an oynanan maçlar — seri skoru ve oynanan harita."
            >
              <div className="space-y-2">
                {LIVE_MATCHES.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </Panel>

            <Panel
              title="Sıradaki"
              count={UPCOMING_MATCHES.length}
              aside="Takvim"
              purpose="Başlaması yakın maçlar — saat, format ve harita durumu."
            >
              <div className="space-y-2">
                {UPCOMING_MATCHES.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </Panel>

            <Panel
              title="Tamamlanan"
              count={COMPLETED_MATCHES.length}
              aside="Arşiv"
              purpose="Bitmiş maçlar — form ve sonuç karşılaştırması."
            >
              <div className="space-y-2">
                {COMPLETED_MATCHES.map((match) => (
                  <MatchCard key={match.id} match={match} />
                ))}
              </div>
            </Panel>
          </div>

          {/* Orta: turnuva özeti + haberler */}
          <div className="space-y-5">
            <TournamentSpotlight />
            <NewsFeed />
          </div>

          {/* Sağ: liderlik tablosu + meta */}
          <div className="space-y-5 lg:col-span-2 xl:col-span-1">
            <Panel
              title="En iyi oyuncular"
              aside="Rating"
              purpose="Rating sıralaması — maçı çeviren oyuncular."
            >
              <Leaderboard rows={leaderboard.slice(0, 8)} />
            </Panel>

            <Panel
              title="Ajan meta"
              aside="Seçim · Kazanma"
              purpose="Seçim ve kazanma oranı — kompozisyon seçimi için."
            >
              <AgentMetaList agents={AGENT_META} />
            </Panel>

            <Panel
              title="Harita meta"
              aside="Pick · Win · Atk"
              purpose="Hangi harita ne kadar oynanıyor, hangi tarafta kazanılıyor."
            >
              <MapMetaList maps={MAP_META} />
            </Panel>
          </div>
        </div>
      </main>

      <footer className="mt-10 border-t border-white/[0.08] py-7">
        <div className="shell flex flex-wrap items-baseline justify-between gap-2">
          <p className="text-[11px] text-white/35">
            SPIKE.gg — canlı skor, turnuva durumu ve oyuncu formunu tek ekranda
            toplar.
          </p>
          <p className="text-[11px] text-white/25">
            MVP · veriler örnek; canlı API entegrasyonu sonraki adımda.
          </p>
        </div>
      </footer>
    </div>
  );
}
