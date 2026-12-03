import { agentIcon, playerPhoto } from "@/lib/assets";
import type { ComputedMetrics } from "@/lib/types";
import type { TeamRef } from "@/lib/mock-data";
import { AgentBadge, PlayerAvatar } from "./Badges";

export interface LeaderboardRow {
  ign: string;
  team: TeamRef;
  agent: string;
  role: string;
  metrics: ComputedMetrics;
}

/**
 * Liderlik tablosu: metrik kısaltmaları `title` ile açıklanır, alt satırda
 * tek satırlık okuma anahtarı (legend) verilir.
 */
export function Leaderboard({ rows }: { rows: LeaderboardRow[] }) {
  return (
    <>
      <ol>
        {rows.map((row, index) => {
          const barWidth = Math.min(100, (row.metrics.rating / 1.45) * 100);
          const top = index === 0;

          return (
            <li
              key={row.ign}
              className="rounded-lg px-3 py-2.5 transition hover:bg-white/[0.04]"
            >
              <div className="flex items-center gap-3">
                <span
                  title={`Sıra ${index + 1} — rating'e göre`}
                  className={`num w-6 shrink-0 text-rank ${
                    top ? "text-accent" : index < 3 ? "text-white/60" : "text-white/25"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>

                <PlayerAvatar ign={row.ign} src={playerPhoto(row.ign)} />

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span
                      title={`${row.ign} — ${row.team.name}`}
                      className="truncate text-[13px] font-semibold text-white"
                    >
                      {row.ign}
                    </span>
                    <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
                      {row.team.tag}
                    </span>
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-white/40">
                    <AgentBadge
                      name={row.agent}
                      src={agentIcon(row.agent)}
                      role={`${row.role} — son maçlarda en çok oynadığı ajan`}
                      size="xs"
                    />
                    <span
                      title="Son maçlarda en çok oynadığı ajan"
                      className="truncate text-white/50"
                    >
                      {row.agent}
                    </span>
                    <span className="text-white/20">·</span>
                    <span title="Ajanın takımdaki rolü">{row.role}</span>
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div
                    title="Rating — 1.00 lig ortalaması; K/D, hasar ve KAST bileşimi"
                    className="num text-[17px] text-white"
                  >
                    {row.metrics.rating.toFixed(2)}
                  </div>
                  <div
                    title="ACS: raunt başına savaş puanı · K/D: öldürme/ölme oranı"
                    className="num text-[10px] text-white/35"
                  >
                    {row.metrics.acs.toFixed(0)} ACS · {row.metrics.kd.toFixed(2)}{" "}
                    K/D
                  </div>
                </div>
              </div>

              <div
                title={`Rating çubuğu: ${row.metrics.rating.toFixed(2)} / 1.45`}
                className="stat-bar mt-2 ml-9 h-[3px]"
              >
                <div
                  className={`h-full rounded-full ${top ? "bg-accent/80" : "bg-white/20"}`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>
            </li>
          );
        })}
      </ol>

      <p className="purpose mt-1.5 border-t border-white/[0.08] px-3 pt-2.5">
        Rating 1.00 = lig ortalaması. ACS raunt başına savaş puanı, K/D
        öldürme/ölme oranı — sıralama rating'e göre.
      </p>
    </>
  );
}
