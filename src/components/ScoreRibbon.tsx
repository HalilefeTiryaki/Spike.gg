import Link from "next/link";
import { teamLogo } from "@/lib/assets";
import type { MockMatch, TeamRef } from "@/lib/mock-data";
import { TeamBadge } from "./Badges";

/**
 * İmza öğe: seri skoru. Büyük rakamlar (clamp 3.5–7rem) hiyerarşiyi taşır;
 * renk/ışıma yok — sadece beyaz tipografi ve tabular hizalama. Tüm sayfadaki
 * tek "büyük" hareket burasıdır.
 */

function TeamSide({ team, side }: { team: TeamRef; side: "A" | "B" }) {
  const isA = side === "A";

  const name = (
    <div className={`min-w-0 ${isA ? "text-right" : "text-left"}`}>
      <div className="truncate text-[15px] font-semibold leading-tight text-white sm:text-[17px]">
        {team.name}
      </div>
      <div className="mt-0.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/40">
        {team.tag}
      </div>
    </div>
  );

  const badge = <TeamBadge team={team} src={teamLogo(team.tag)} size="lg" />;

  return (
    <div
      className={`flex min-w-0 items-center gap-2.5 sm:gap-4 ${
        isA ? "justify-end" : "justify-start"
      }`}
    >
      {isA ? (
        <>
          {name}
          {badge}
        </>
      ) : (
        <>
          {badge}
          {name}
        </>
      )}
    </div>
  );
}

export function ScoreRibbon({ match }: { match: MockMatch }) {
  return (
    <section className="card animate-rise px-5 py-6 sm:px-8 sm:py-7">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <span className="eyebrow">{match.tournament}</span>
        <span className="inline-flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/55">
          <span className="h-1.5 w-1.5 rounded-full bg-accent" />
          Canlı
        </span>
      </div>

      <p className="purpose mt-1.5">
        Canlı maç merkezi: seri skoru, oynanan harita ve raunt skoru tek bakışta.
      </p>

      <div className="mt-5 grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 sm:gap-8">
        <TeamSide team={match.teamA} side="A" />

        <div
          className="num px-1 text-center text-score-hero text-white"
          title={`Seri skoru ${match.scoreA} – ${match.scoreB} (${match.format})`}
        >
          {match.scoreA}
          <span className="px-1 text-white/25 sm:px-2">:</span>
          {match.scoreB}
        </div>

        <TeamSide team={match.teamB} side="B" />
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-t border-white/[0.08] pt-3.5 text-[11px] text-white/45">
        <span
          title="Maç formatı, oynanan harita ve raunt skoru, tur bilgisi"
          className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1"
        >
          <span className="font-semibold text-white/75">{match.format}</span>
          <span className="h-1 w-1 rounded-full bg-white/25" />
          <span className="truncate">{match.mapLabel}</span>
          <span className="h-1 w-1 rounded-full bg-white/25" />
          <span className="truncate">{match.stage}</span>
        </span>

        <Link
          href="/bracket"
          title="Turnuvanın çift eleme bracket'ini aç"
          className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-white/[0.12] px-3.5 py-1.5 text-[12px] font-semibold text-white/70 transition hover:border-accent/45 hover:text-white"
        >
          Bracket'i gör
          <span aria-hidden>→</span>
        </Link>
      </div>
    </section>
  );
}
