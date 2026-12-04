import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import { TeamList } from "@/components/TeamList";
import { toTeamSummary } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Takımlar — SPIKE.gg",
  description:
    "Toplanan maçlardan sayılan takım listesi: logo, maç sayısı, galibiyet/mağlubiyet ve kazanma oranı.",
};

export default async function TeamsPage() {
  const data = await fetchAggregatedEsportsData();
  const teams = data.teams.map(toTeamSummary);
  const liveCount = data.matches.filter((match) => match.status === "LIVE").length;

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/takimlar" />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="Takım merkezi"
          title="Takımlar"
          purpose="Her takım toplanan maçlardan sayılır: oynadığı maç, galibiyet/mağlubiyet ve kazanma oranı veri setindeki sonuçlardan gelir; logo kaynağın verdiği adresten."
          aside={<span className="chip">{teams.length} takım</span>}
        />

        <div className="mt-5">
          <Panel
            title="Takım listesi"
            count={teams.length}
            aside="Maçtan"
            purpose="Veri setindeki bütün takımlar — maç sayısına göre sıralı."
          >
            {teams.length > 0 ? (
              <TeamList teams={teams} />
            ) : (
              <EmptyNote>
                Takım özeti maçlardan üretilir; maç verisi gelince dolacak.
              </EmptyNote>
            )}
          </Panel>
        </div>
      </main>
    </div>
  );
}
