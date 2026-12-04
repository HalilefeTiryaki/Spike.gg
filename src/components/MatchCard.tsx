import Link from "next/link";
import { teamLogo } from "@/lib/assets";
import type { MatchView, TeamView } from "@/lib/view";
import { TeamBadge } from "./Badges";

function TeamRow({
  team,
  score,
  state,
  live,
}: {
  team: TeamView;
  score: number;
  state: "winner" | "loser" | "neutral";
  live: boolean;
}) {
  return (
    <div className="flex items-center gap-2.5">
      <TeamBadge team={team} src={teamLogo(team.tag)} />
      <span
        className={`min-w-0 flex-1 truncate text-[13px] font-medium ${
          state === "loser" ? "text-white/35" : "text-white/85"
        }`}
      >
        {team.name}
      </span>
      <span
        title={`${team.name} seri skoru: ${score}`}
        className={`num w-6 text-right ${
          state === "winner"
            ? "text-[19px] text-white"
            : state === "loser"
              ? "text-[17px] text-white/25"
              : live
                ? "text-[19px] text-white"
                : "text-[17px] text-white/45"
        }`}
      >
        {score}
      </span>
    </div>
  );
}

export function MatchCard({ match }: { match: MatchView }) {
  const live = match.status === "LIVE";
  const left = [match.format, match.detail].filter(Boolean).join(" · ");

  return (
    <article
      className={`rounded-panel border p-3.5 transition ${
        live
          ? "card-live"
          : "border-white/[0.08] bg-white/[0.024] hover:border-white/[0.14] hover:bg-white/[0.04]"
      }`}
    >
      <Link
        href={match.detailHref}
        title={`${match.teamA.name} – ${match.teamB.name} maç detayı`}
        className="block"
      >
      <div className="mb-2.5 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
        <span className="truncate" title="Turnuva">
          {match.tournament}
        </span>
        {live ? (
          <span
            title="Maç şu an oynanıyor"
            className="flex shrink-0 items-center gap-1.5 text-accent"
          >
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Canlı
          </span>
        ) : (
          <span
            title={
              match.status === "UPCOMING"
                ? "Maçın başlama zamanı"
                : "Maçın oynandığı gün"
            }
            className="shrink-0 text-white/55"
          >
            {match.timeLabel}
          </span>
        )}
      </div>

      <div className="space-y-1.5">
        <TeamRow
          team={match.teamA}
          score={match.scoreA}
          state={
            match.winner === "A"
              ? "winner"
              : match.winner === "B"
                ? "loser"
                : "neutral"
          }
          live={live}
        />
        <TeamRow
          team={match.teamB}
          score={match.scoreB}
          state={
            match.winner === "B"
              ? "winner"
              : match.winner === "A"
                ? "loser"
                : "neutral"
          }
          live={live}
        />
      </div>
      </Link>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2 text-[10.5px] text-white/40">
        <span
          title="Seri formatı, oynanan harita / raunt skoru veya tur bilgisi"
          className="min-w-0 truncate"
        >
          {left || match.stage || "—"}
        </span>
        <span className="flex shrink-0 items-center gap-2">
          {match.href && (
            <a
              href={match.href}
              target="_blank"
              rel="noreferrer"
              title={`Maçı kaynağında aç (${match.sourceLabel})`}
              className="truncate text-white/30 transition hover:text-white/70"
            >
              {match.sourceLabel}
            </a>
          )}
          <Link
            href={match.detailHref}
            title="Maç detayı: harita kırılımı, raunt anları ve tekrar videoları"
            className="shrink-0 rounded-full border border-white/[0.12] px-2 py-[1px] text-[9.5px] font-semibold uppercase tracking-[0.12em] text-white/40 transition hover:border-white/25 hover:text-white"
          >
            Detay
          </Link>
        </span>
      </div>
    </article>
  );
}
