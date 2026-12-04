import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Leaderboard } from "@/components/Leaderboard";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import { toPlayerRow } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Oyuncular — SPIKE.gg",
  description:
    "Oyuncu listesi: profil fotoğrafı, takım, en çok oynadığı ajan, rating, ACS ve K/D.",
};

export default async function PlayersPage() {
  const data = await fetchAggregatedEsportsData();
  const players = data.players.map(toPlayerRow);
  const liveCount = data.matches.filter((match) => match.status === "LIVE").length;
  const withPhoto = data.players.filter((player) => player.photoUrl).length;

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/oyuncular" />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="Oyuncu merkezi"
          title="Oyuncular"
          purpose="Kaynağın istatistik tablosundaki bütün oyuncular; fotoğrafı ve ajan ikonu kaynaktan gelir, gelmiyorsa nötr yer tutucu gösterilir."
          aside={
            <span className="chip">
              {withPhoto} fotoğraflı / {players.length} oyuncu
            </span>
          }
        />

        <div className="mt-5">
          <Panel
            title="Rating sıralaması"
            count={players.length}
            aside="Rating"
            purpose="Bütün oyuncular rating'e göre sıralı — alt satırda ACS ve K/D."
          >
            {players.length > 0 ? (
              <Leaderboard rows={players} />
            ) : (
              <EmptyNote>
                Oyuncu istatistikleri kaynağından veri alınamadı.
              </EmptyNote>
            )}
          </Panel>
        </div>
      </main>
    </div>
  );
}
