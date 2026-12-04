import Link from "next/link";
import { agentIcon, playerPhoto } from "@/lib/assets";
import type { PlayerRowView } from "@/lib/view";
import { AgentBadge, PlayerAvatar } from "./Badges";

/**
 * Liderlik tablosu: rating kaynağın verdiği değerdir; alt satırda ACS ve K/D
 * okunur. Takım bilgisi kaynakta yoksa ülke kodu gösterilir.
 */
export function Leaderboard({ rows }: { rows: PlayerRowView[] }) {
  return (
    <>
      <ol>
        {rows.map((row, index) => {
          const barWidth = Math.min(100, (row.rating / 1.45) * 100);
          const top = index === 0;
          const affiliation = row.teamTag ?? row.country;

          return (
            <li key={row.id || row.ign}>
              <Link
                href={`/oyuncular/${encodeURIComponent(row.id || row.ign)}`}
                title={`${row.ign} — oyuncu detayı`}
                className="block rounded-lg px-3 py-2.5 transition hover:bg-white/[0.04]"
              >
              <div className="flex items-center gap-3">
                <span
                  title={`Sıra ${index + 1} — rating'e göre`}
                  className={`num w-6 shrink-0 text-rank ${
                    top
                      ? "text-accent"
                      : index < 3
                        ? "text-white/60"
                        : "text-white/25"
                  }`}
                >
                  {String(index + 1).padStart(2, "0")}
                </span>

                {/* Fotoğraf kaynaktan (Liquipedia) gelir; yoksa yerel dosya. */}
                <PlayerAvatar ign={row.ign} src={row.photoUrl ?? playerPhoto(row.ign)} />

                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline gap-2">
                    <span
                      title={`${row.ign}${
                        row.teamTag ? ` — ${row.teamTag}` : ""
                      }`}
                      className="truncate text-[13px] font-semibold text-white"
                    >
                      {row.ign}
                    </span>
                    {affiliation && (
                      <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
                        {affiliation}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 flex items-center gap-1.5 text-[10.5px] text-white/40">
                    <AgentBadge
                      name={row.agent}
                      src={row.agentIconUrl ?? agentIcon(row.agent)}
                      role={
                        row.role
                          ? `${row.role} — en çok oynadığı ajan`
                          : undefined
                      }
                      size="xs"
                    />
                    <span
                      title="En çok oynadığı ajan"
                      className="truncate text-white/50"
                    >
                      {row.agent}
                    </span>
                    {row.role && (
                      <>
                        <span className="text-white/20">·</span>
                        <span title="Ajanın takımdaki rolü">{row.role}</span>
                      </>
                    )}
                  </div>
                </div>

                <div className="shrink-0 text-right">
                  <div
                    title="Rating — kaynağın verdiği performans puanı"
                    className="num text-[17px] text-white"
                  >
                    {row.rating.toFixed(2)}
                  </div>
                  <div
                    title="ACS: raunt başına savaş puanı · K/D: öldürme/ölme oranı"
                    className="num text-[10px] text-white/35"
                  >
                    {row.acs.toFixed(0)} ACS · {row.kd.toFixed(2)} K/D
                  </div>
                </div>
              </div>

              <div
                title={`Rating çubuğu: ${row.rating.toFixed(2)} / 1.45`}
                className="stat-bar mt-2 ml-9 h-[3px]"
              >
                <div
                  className={`h-full rounded-full ${top ? "bg-accent/80" : "bg-white/20"}`}
                  style={{ width: `${barWidth}%` }}
                />
              </div>
              </Link>
            </li>
          );
        })}
      </ol>

      <p className="purpose mt-1.5 border-t border-white/[0.08] px-3 pt-2.5">
        Rating ve ACS doğrudan kaynağın istatistik tablosundan gelir; sıralama
        rating'e göre. ACS raunt başına savaş puanı, K/D öldürme/ölme oranı.
      </p>
    </>
  );
}
