import Link from "next/link";
import { teamLogo } from "@/lib/assets";
import type { TeamSummaryView } from "@/lib/view";
import { TeamBadge } from "./Badges";

/**
 * Takımlar: toplanan maçlardan sayılan takım özetleri. Logo kaynağın verdiği
 * adresten (Liquipedia / GRID), yoksa `public/teams/<etiket>.png`, o da yoksa
 * nötr rozetten gelir; kodda logo çizilmez.
 *
 * Galibiyet/mağlubiyet yalnızca tamamlanan ve skoru olan maçlardan sayılır;
 * kazanma oranı tamamlanan maç oranıdır. Eksik fikstür tamamlanmaz.
 */
export function TeamList({ teams }: { teams: TeamSummaryView[] }) {
  return (
    <>
      <ul className="space-y-0.5">
        {teams.map((team) => {
          const decided = team.wins + team.losses;
          const barWidth = Math.min(100, team.winRate * 100);

          return (
            <li key={team.id}>
              <Link
                href={team.detailHref}
                title={`${team.name} — ${team.matches} maç · takım detayı`}
                className="block rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
              >
              <div className="flex items-center gap-2.5">
                <TeamBadge
                  team={{
                    name: team.name,
                    tag: team.tag,
                    logoUrl: team.logoUrl,
                  }}
                  src={teamLogo(team.tag)}
                />

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span className="truncate text-[12.5px] font-medium text-white/85">
                      {team.name}
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/30">
                      {team.tag}
                    </span>
                  </div>
                  <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-white/40">
                    <span title="Veri setindeki maç sayısı">
                      {team.matches} maç
                    </span>
                    <span className="text-white/20">·</span>
                    <span title="Tamamlanan maçlarda galibiyet – mağlubiyet">
                      {team.wins}G – {team.losses}M
                    </span>
                    {team.lastPlayedLabel && (
                      <>
                        <span className="text-white/20">·</span>
                        <span title="Veri setindeki son maçın günü">
                          {team.lastPlayedLabel}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                <span
                  title={
                    decided > 0
                      ? `Kazanma oranı: ${Math.round(team.winRate * 100)}% · ${decided} tamamlanan maç`
                      : "Tamamlanan maç yok — oran gösterilmez"
                  }
                  className="num shrink-0 text-[12.5px] text-white/70"
                >
                  {decided > 0 ? `${Math.round(team.winRate * 100)}%` : "—"}
                </span>
              </div>

              <div className="stat-bar mt-1.5 h-[3px]">
                <div
                  className="h-full rounded-full bg-white/20"
                  style={{ width: `${barWidth}%` }}
                />
              </div>
              </Link>
            </li>
          );
        })}
      </ul>

      <p className="purpose mt-1.5 border-t border-white/[0.08] px-3 pt-2.5">
        Takımlar maçlardan sayılır: maç, galibiyet ve mağlubiyet yalnızca
        toplanan veriyi sayar; kazanma oranı tamamlanan maçlardan hesaplanır.
      </p>
    </>
  );
}
