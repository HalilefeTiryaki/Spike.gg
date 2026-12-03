import { teamLogo } from "@/lib/assets";
import type { MockMatch, TeamRef } from "@/lib/mock-data";
import { TeamBadge } from "./Badges";

function TeamRow({
  team,
  score,
  state,
  live,
  format,
}: {
  team: TeamRef;
  score: number;
  state: "winner" | "loser" | "neutral";
  live: boolean;
  format: string;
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
        title={`${team.name} seri skoru: ${score} (${format})`}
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

export function MatchCard({ match }: { match: MockMatch }) {
  const live = match.status === "LIVE";

  return (
    <article
      className={`rounded-panel border p-3.5 transition ${
        live
          ? "card-live"
          : "border-white/[0.08] bg-white/[0.024] hover:border-white/[0.14] hover:bg-white/[0.04]"
      }`}
    >
      <div className="mb-2.5 flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
        <span className="truncate">{match.tournament}</span>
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
                : "Maçın oynandığı tarih"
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
          format={match.format}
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
          format={match.format}
        />
      </div>

      <div className="mt-2.5 flex items-center justify-between gap-2 border-t border-white/[0.08] pt-2 text-[10.5px] text-white/40">
        <span
          title="Format ve oynanan haritalar / raunt skoru"
          className="truncate"
        >
          <span className="font-semibold text-white/60">{match.format}</span>
          <span className="mx-1.5 text-white/20">·</span>
          {match.mapLabel}
        </span>
        <span
          title="Turnuvadaki tur ve grup bilgisi"
          className="shrink-0 truncate text-white/30"
        >
          {match.status === "COMPLETED"
            ? (match.stage.split("·")[1]?.trim() ?? "Tamamlandı")
            : match.stage}
        </span>
      </div>
    </article>
  );
}
