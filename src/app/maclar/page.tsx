import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { MatchCard } from "@/components/MatchCard";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import { toMatchView } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";
import type { MatchStatus } from "@/types/esports";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Maçlar — SPIKE.gg",
  description:
    "Yaklaşan, canlı ve tamamlanan Valorant maçları; başlama saati, seri formatı, skor ve turnuva bilgisiyle.",
};

const GROUPS: {
  status: MatchStatus;
  title: string;
  aside: string;
  purpose: string;
  empty: string;
}[] = [
  {
    status: "LIVE",
    title: "Canlı",
    aside: "Skor",
    purpose: "Şu an oynanan maçlar — skor ve durum kaynağın canlı verisinden.",
    empty: "Şu anda canlı maç yok.",
  },
  {
    status: "UPCOMING",
    title: "Yaklaşan",
    aside: "Takvim",
    purpose:
      "Başlaması beklenen bütün maçlar — gün, saat, format ve turnuva bilgisiyle.",
    empty: "Kaynaklarda yaklaşan maç bulunamadı.",
  },
  {
    status: "COMPLETED",
    title: "Tamamlanan",
    aside: "Arşiv",
    purpose: "Oynanmış bütün maçlar — skor ve kazanan kaynaktan gelir.",
    empty: "Kaynaktan tamamlanan maç alınamadı.",
  },
];

export default async function MatchesPage() {
  const data = await fetchAggregatedEsportsData();
  const matches = data.matches.map((match) => toMatchView(match));
  const liveCount = matches.filter((match) => match.status === "LIVE").length;

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/maclar" />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="Maç merkezi"
          title="Maçlar"
          purpose="Yaklaşan, canlı ve tamamlanan bütün maçlar tek sayfada; her kart kaynağın verdiği saat, format ve skoru gösterir."
          aside={<span className="chip">{matches.length} maç</span>}
        />

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
          {GROUPS.map((group) => {
            const rows = matches.filter((match) => match.status === group.status);

            return (
              <Panel
                key={group.status}
                title={group.title}
                count={rows.length}
                aside={group.aside}
                purpose={group.purpose}
              >
                {rows.length > 0 ? (
                  <div className="space-y-2">
                    {rows.map((match) => (
                      <MatchCard key={match.id} match={match} />
                    ))}
                  </div>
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
