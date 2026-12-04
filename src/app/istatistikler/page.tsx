import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { AgentMetaList } from "@/components/MetaLists";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import type { PlayerRowView } from "@/lib/view";
import { toPlayerRow } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";
import type { UnifiedPlayerStats } from "@/types/esports";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "İstatistikler — SPIKE.gg",
  description:
    "Ajan seçim payı, rol dağılımı ve rating/ACS/K/D liderleri — hepsi kaynağın istatistik satırlarından.",
};

/** Lider listesi: sıra, oyuncu, takım ve tek bir metrik. */
function LeaderList({
  rows,
  digits,
  unit,
}: {
  rows: { ign: string; teamTag?: string; value: number }[];
  digits: number;
  unit: string;
}) {
  return (
    <ol>
      {rows.map((row, index) => (
        <li
          key={row.ign}
          title={`${row.ign}: ${row.value.toFixed(digits)} ${unit}`}
          className="flex items-center gap-2.5 rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
        >
          <span className="num w-6 shrink-0 text-rank text-white/30">
            {String(index + 1).padStart(2, "0")}
          </span>
          <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-white/85">
            {row.ign}
          </span>
          {row.teamTag && (
            <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/30">
              {row.teamTag}
            </span>
          )}
          <span className="num shrink-0 text-[12.5px] text-white/80">
            {row.value.toFixed(digits)}
          </span>
        </li>
      ))}
    </ol>
  );
}

function leaderRows(
  players: UnifiedPlayerStats[],
  metric: (player: UnifiedPlayerStats) => number,
): { ign: string; teamTag?: string; value: number }[] {
  return [...players]
    .sort((a, b) => metric(b) - metric(a))
    .slice(0, 12)
    .map((player) => ({
      ign: player.ign,
      teamTag: player.team?.tag,
      value: metric(player),
    }));
}

export default async function StatsPage() {
  const data = await fetchAggregatedEsportsData();
  const liveCount = data.matches.filter((match) => match.status === "LIVE").length;
  const players: PlayerRowView[] = data.players.map(toPlayerRow);

  /* Rol dağılımı: oyuncu satırlarının rolü sayılır (ajan rolü kaynaktan). */
  const roleCounts = new Map<string, number>();
  for (const player of data.players) {
    if (!player.role) continue;
    roleCounts.set(player.role, (roleCounts.get(player.role) ?? 0) + 1);
  }
  const roleTotal = [...roleCounts.values()].reduce((sum, count) => sum + count, 0);
  const roles = [...roleCounts.entries()]
    .map(([role, count]) => ({
      role,
      share: roleTotal > 0 ? count / roleTotal : 0,
      count,
    }))
    .sort((a, b) => b.share - a.share);

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/istatistikler" />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="İstatistik merkezi"
          title="İstatistikler"
          purpose="Ajan seçim payı, oyuncuların rol dağılımı ve rating/ACS/K/D liderleri — hepsi kaynağın verdiği istatistik satırlarından hesaplanır."
          aside={<span className="chip">{players.length} oyuncu satırı</span>}
        />

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2 xl:grid-cols-3">
          <Panel
            title="Ajan meta"
            count={data.agents.length}
            aside="Seçim payı"
            purpose="İstatistik satırlarındaki ajan yüzdelerinin ortalaması — kompozisyon seçimini buradan oku."
          >
            {data.agents.length > 0 ? (
              <AgentMetaList agents={data.agents.slice(0, 20)} />
            ) : (
              <EmptyNote>Ajan meta, oyuncu istatistik satırlarından üretilir.</EmptyNote>
            )}
          </Panel>

          <Panel
            title="Rol dağılımı"
            count={roles.length}
            aside="Satır"
            purpose="Oyuncuların oynadığı rollerin dağılımı — kaynağın verdiği en çok oynanan ajanın rolü."
          >
            {roles.length > 0 ? (
              <ul className="space-y-0.5">
                {roles.map((row) => (
                  <li
                    key={row.role}
                    title={`${row.role}: ${row.count} oyuncu satırı (${Math.round(row.share * 100)}%)`}
                    className="rounded-lg px-3 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-white/85">
                        {row.role}
                      </span>
                      <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-white/30">
                        {row.count} oyuncu
                      </span>
                      <span className="num w-11 shrink-0 text-right text-[11.5px] text-white/80">
                        {Math.round(row.share * 100)}%
                      </span>
                    </div>
                    <div className="stat-bar mt-1.5 h-[3px]">
                      <div
                        className="h-full rounded-full bg-white/20"
                        style={{ width: `${Math.min(100, row.share * 100)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyNote>Rol bilgisi oyuncu satırlarında yok.</EmptyNote>
            )}
          </Panel>

          <Panel
            title="Rating liderleri"
            count={Math.min(12, players.length)}
            aside="İlk 12"
            purpose="Kaynağın performans puanına göre en yüksek oyuncular."
          >
            {players.length > 0 ? (
              <LeaderList
                rows={leaderRows(data.players, (player) => player.rating)}
                digits={2}
                unit="rating"
              />
            ) : (
              <EmptyNote>Oyuncu istatistikleri alınamadı.</EmptyNote>
            )}
          </Panel>

          <Panel
            title="ACS liderleri"
            count={Math.min(12, players.length)}
            aside="İlk 12"
            purpose="Raunt başına savaş puanı (ACS) en yüksek oyuncular."
          >
            {players.length > 0 ? (
              <LeaderList
                rows={leaderRows(data.players, (player) => player.acs)}
                digits={0}
                unit="ACS"
              />
            ) : (
              <EmptyNote>Oyuncu istatistikleri alınamadı.</EmptyNote>
            )}
          </Panel>

          <Panel
            title="K/D liderleri"
            count={Math.min(12, players.length)}
            aside="İlk 12"
            purpose="Öldürme/ölme oranı en yüksek oyuncular."
          >
            {players.length > 0 ? (
              <LeaderList
                rows={leaderRows(data.players, (player) => player.kd)}
                digits={2}
                unit="K/D"
              />
            ) : (
              <EmptyNote>Oyuncu istatistikleri alınamadı.</EmptyNote>
            )}
          </Panel>
        </div>
      </main>
    </div>
  );
}
