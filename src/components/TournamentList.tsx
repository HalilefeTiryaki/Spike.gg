import Link from "next/link";
import type { TournamentView } from "@/lib/view";
import { tournamentStatusLabel } from "@/lib/view";

/**
 * Turnuva listesi: her satır gerçek bir turnuvayı gösterir. Ad, tur ve görsel
 * kaynaktan; maç/takım sayıları toplanan veri setinden gelir.
 */
export function TournamentList({
  tournaments,
}: {
  tournaments: TournamentView[];
}) {
  return (
    <>
      <ul className="space-y-0.5">
        {tournaments.map((tournament) => {
          const body = (
            <div className="flex items-center gap-2.5">
              <span
                title={`${tournament.name} logosu`}
                className="grid h-8 w-8 shrink-0 place-items-center overflow-hidden rounded-md border border-white/[0.12] bg-white/[0.92] p-[3px]"
              >
                {tournament.logoUrl ? (
                  <img
                    src={tournament.logoUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                ) : (
                  <span className="text-[9px] font-semibold uppercase text-white/35">
                    T
                  </span>
                )}
              </span>

              <div className="min-w-0 flex-1">
                <div
                  title={tournament.name}
                  className="truncate text-[12.5px] font-medium text-white/85"
                >
                  {tournament.name}
                </div>
                <div className="mt-0.5 flex items-center gap-1.5 text-[10.5px] text-white/40">
                  <span title="Veri setindeki maç sayısı">
                    {tournament.matchCount} maç
                  </span>
                  <span className="text-white/20">·</span>
                  <span title="Veri setindeki farklı takım sayısı">
                    {tournament.teamCount} takım
                  </span>
                  {tournament.datesLabel && (
                    <>
                      <span className="text-white/20">·</span>
                      <span title="Veri setindeki maç tarih aralığı">
                        {tournament.datesLabel}
                      </span>
                    </>
                  )}
                </div>
              </div>

              <span className="shrink-0 text-[10px] font-semibold uppercase tracking-[0.14em] text-white/35">
                {tournamentStatusLabel(tournament.status)}
              </span>
            </div>
          );

          return (
            <li
              key={tournament.detailHref}
              className="flex items-center gap-1 rounded-lg transition hover:bg-white/[0.04]"
            >
              <Link
                href={tournament.detailHref}
                title={`${tournament.name} — turnuva detayı`}
                className="block min-w-0 flex-1 px-3 py-2"
              >
                {body}
              </Link>
              {tournament.href && (
                <a
                  href={tournament.href}
                  target="_blank"
                  rel="noreferrer"
                  title={`Turnuvayı ${tournament.sourceLabel} üzerinde aç`}
                  className="shrink-0 px-2 text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/25 transition hover:text-white/70"
                >
                  Kaynak
                </a>
              )}
            </li>
          );
        })}
      </ul>

      <p className="purpose mt-1.5 border-t border-white/[0.08] px-3 pt-2.5">
        Turnuvalar maçlardan kurulur: maç ve takım sayıları yalnızca toplanan
        veriyi sayar, ödül havuzu gibi alanlar kaynak vermiyorsa gösterilmez.
      </p>
    </>
  );
}
