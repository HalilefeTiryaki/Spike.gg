import { teamLogo } from "@/lib/assets";
import type { BracketMatch, TeamRef } from "@/lib/mock-data";
import { TeamBadge } from "./Badges";

type TeamState = "winner" | "loser" | "neutral";

function stateOf(match: BracketMatch, side: "A" | "B"): TeamState {
  if (!match.winner) return "neutral";
  return match.winner === side ? "winner" : "loser";
}

function TeamLine({
  team,
  placeholder,
  score,
  state,
}: {
  team?: TeamRef;
  placeholder?: string;
  score?: number;
  state: TeamState;
}) {
  return (
    <div className="flex items-center gap-2">
      {team ? (
        <TeamBadge team={team} src={teamLogo(team.tag)} />
      ) : (
        <span className="h-7 w-7 shrink-0 rounded-md border border-dashed border-white/[0.12]" />
      )}
      <span
        className={`min-w-0 flex-1 truncate text-[12.5px] ${
          team
            ? state === "loser"
              ? "text-white/35"
              : "font-medium text-white/85"
            : "italic text-white/30"
        }`}
      >
        {team?.name ?? placeholder ?? "TBD"}
      </span>
      <span
        title={
          score === undefined
            ? "Skor henüz yok"
            : `${team?.name ?? "Takım"} seri skoru: ${score}`
        }
        className={`num w-4 shrink-0 text-right text-[14px] ${
          state === "winner" ? "text-white" : "text-white/30"
        }`}
      >
        {score ?? "–"}
      </span>
    </div>
  );
}

export function BracketCard({ match }: { match: BracketMatch }) {
  const live = match.status === "LIVE";

  return (
    <article
      className={`rounded-panel border p-3 transition ${
        live
          ? "card-live"
          : match.status === "COMPLETED"
            ? "border-white/[0.08] bg-white/[0.03] hover:border-white/[0.14]"
            : "border-dashed border-white/[0.12] bg-white/[0.018]"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2 text-[9.5px] font-semibold uppercase tracking-[0.16em] text-white/40">
        <span title="Seri formatı">{match.format}</span>
        {live ? (
          <span className="flex items-center gap-1.5 tracking-[0.16em] text-accent">
            <span className="h-1.5 w-1.5 rounded-full bg-accent" />
            Canlı
          </span>
        ) : (
          <span
            title={
              match.status === "COMPLETED"
                ? "Maçın oynandığı gün"
                : "Planlanan maç günü"
            }
            className={match.status === "COMPLETED" ? "text-white/25" : ""}
          >
            {match.timeLabel}
          </span>
        )}
      </div>

      <div className="space-y-1">
        <TeamLine
          team={match.teamA}
          placeholder={match.placeholderA}
          score={match.scoreA}
          state={stateOf(match, "A")}
        />
        <TeamLine
          team={match.teamB}
          placeholder={match.placeholderB}
          score={match.scoreB}
          state={stateOf(match, "B")}
        />
      </div>

      {match.detail && (
        <div className="mt-2 truncate border-t border-white/[0.08] pt-2 text-[10px] text-white/40">
          {match.detail}
        </div>
      )}
    </article>
  );
}

/** Bir tur: sabit yükseklikteki kolonda maçlar eşit aralıkla dağıtılır. */
export function BracketRound({
  title,
  purpose,
  matches,
}: {
  title: string;
  purpose: string;
  matches: BracketMatch[];
}) {
  return (
    <div className="flex min-w-[210px] flex-1 flex-col">
      <h3 title={purpose} className="eyebrow mb-0.5">
        {title}
      </h3>
      <p className="purpose mb-3">{purpose}</p>
      <div className="flex flex-1 flex-col justify-around gap-3">
        {matches.map((match) => (
          <BracketCard key={match.id} match={match} />
        ))}
      </div>
    </div>
  );
}
