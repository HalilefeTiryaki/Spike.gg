import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import { TournamentList } from "@/components/TournamentList";
import { toTournamentView, type TournamentView } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Turnuvalar — SPIKE.gg",
  description:
    "Toplanan maçlardan kurulan turnuva listesi: durum, tarih aralığı, maç ve takım sayısı.",
};

const GROUPS: {
  status: TournamentView["status"];
  title: string;
  aside: string;
  purpose: string;
  empty: string;
}[] = [
  {
    status: "ONGOING",
    title: "Süren",
    aside: "Şimdi",
    purpose:
      "Şu an maçı olan turnuvalar — canlı veya yaklaşan maç barındıranlar.",
    empty: "Şu an maçı olan turnuva yok.",
  },
  {
    status: "UPCOMING",
    title: "Yaklaşan",
    aside: "Takvim",
    purpose:
      "Maçları henüz başlamamış turnuvalar — ilk maçın tarihi ve format bilgisiyle.",
    empty: "Kaynaklarda yaklaşan turnuva bulunamadı.",
  },
  {
    status: "COMPLETED",
    title: "Tamamlanan",
    aside: "Arşiv",
    purpose: "Bütün maçları oynanmış turnuvalar — veri setindeki tarih aralığıyla.",
    empty: "Kaynaktan tamamlanan turnuva alınamadı.",
  },
];

export default async function TournamentsPage() {
  const data = await fetchAggregatedEsportsData();
  const tournaments = data.tournaments.map(toTournamentView);
  const liveCount = data.matches.filter((match) => match.status === "LIVE").length;

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/turnuvalar" />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="Turnuva merkezi"
          title="Turnuvalar"
          purpose="Turnuvalar toplanan maçlardan kurulur: ad ve görsel kaynaktan, maç/takım sayısı ile tarih aralığı veri setinden gelir."
          aside={<span className="chip">{tournaments.length} turnuva</span>}
        />

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {GROUPS.map((group) => {
            const rows = tournaments.filter(
              (tournament) => tournament.status === group.status,
            );

            return (
              <Panel
                key={group.status}
                title={group.title}
                count={rows.length}
                aside={group.aside}
                purpose={group.purpose}
              >
                {rows.length > 0 ? (
                  <TournamentList tournaments={rows} />
                ) : (
                  <EmptyNote>{group.empty}</EmptyNote>
                )}
              </Panel>
            );
          })}
        </div>
      </main>
    </div>
  );
}
