import { teamLogo } from "@/lib/assets";
import type { MatchView, TeamView, TournamentView } from "@/lib/view";
import type { SourceHealth } from "@/types/esports";
import { TeamBadge } from "./Badges";

/**
 * GRID akışı: toplayıcının GRID adaptöründen gelen yaklaşan ve tamamlanan
 * serileri ile turnuvaları. Diğer panellerle aynı birleşik veri setinden
 * süzülür; GRID Central Data skor taşımadığı için skoru olmayan tamamlanan
 * seride "0 - 0" yazılmaz, skor hiç gösterilmez.
 */

function TeamLine({
  team,
  score,
  showScore,
}: {
  team: TeamView;
  score: number;
  showScore: boolean;
}) {
  return (
    <div className="flex items-center gap-2">
      <TeamBadge team={team} src={teamLogo(team.tag)} />
      <span className="min-w-0 flex-1 truncate text-[12px] text-white/75">
        {team.name}
      </span>
      {showScore && (
        <span className="num shrink-0 text-[11px] text-white/40">{score}</span>
      )}
    </div>
  );
}

function MatchRow({ match }: { match: MatchView }) {
  const showScore = match.scoreA + match.scoreB > 0;

  return (
    <li className="rounded-lg px-3 py-2 transition hover:bg-white/[0.04]">
      <div className="mb-1.5 flex items-center justify-between gap-2 text-[10px] text-white/35">
        <span
          className="truncate"
          title={
            match.stage ? `${match.tournament} · ${match.stage}` : match.tournament
          }
        >
          {match.tournament}
        </span>
        <span className="shrink-0" title="Serinin başlama zamanı">
          {match.timeLabel}
        </span>
      </div>

      <div className="space-y-1">
        <TeamLine team={match.teamA} score={match.scoreA} showScore={showScore} />
        <TeamLine team={match.teamB} score={match.scoreB} showScore={showScore} />
      </div>
    </li>
  );
}

function TournamentRow({ tournament }: { tournament: TournamentView }) {
  return (
    <li className="flex items-center gap-2 rounded-lg px-3 py-1.5">
      <span
        title={`${tournament.name} logosu`}
        className="grid h-6 w-6 shrink-0 place-items-center overflow-hidden rounded border border-white/[0.12] bg-white/[0.92] p-[2px]"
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
          <span className="text-[8px] font-semibold uppercase text-white/35">
            G
          </span>
        )}
      </span>
      <span
        className="min-w-0 flex-1 truncate text-[11.5px] text-white/70"
        title={tournament.name}
      >
        {tournament.name}
      </span>
      <span
        title="Bu turnuvada veri setindeki maç sayısı"
        className="num shrink-0 text-[10px] text-white/30"
      >
        {tournament.matchCount}
      </span>
    </li>
  );
}

export function GridSchedule({
  upcoming,
  completed,
  tournaments,
  health,
}: {
  upcoming: MatchView[];
  completed: MatchView[];
  tournaments: TournamentView[];
  health?: SourceHealth;
}) {
  const detail = [health?.error, ...(health?.warnings ?? [])]
    .filter(Boolean)
    .join(" · ");

  const nothing =
    upcoming.length === 0 &&
    completed.length === 0 &&
    tournaments.length === 0;

  if (nothing) {
    return (
      <p className="px-3 py-6 text-center text-[11.5px] leading-relaxed text-white/35">
        {health?.status === "disabled"
          ? "GRID anahtarı tanımlı değil — .env.local içine GRID_API_KEY eklenince bu panel dolar."
          : detail || "GRID şu an yaklaşan veya tamamlanan seri döndürmedi."}
      </p>
    );
  }

  return (
    <div className="space-y-2">
      <div className="grid gap-2 sm:grid-cols-2">
        <section>
          <h3 className="eyebrow px-3 py-1.5">Yaklaşan</h3>
          {upcoming.length > 0 ? (
            <ul>
              {upcoming.map((match) => (
                <MatchRow key={match.id} match={match} />
              ))}
            </ul>
          ) : (
            <p className="px-3 pb-2 text-[10.5px] text-white/30">
              Yaklaşan seri yok.
            </p>
          )}
        </section>

        <section>
          <h3 className="eyebrow px-3 py-1.5">Tamamlanan</h3>
          {completed.length > 0 ? (
            <ul>
              {completed.map((match) => (
                <MatchRow key={match.id} match={match} />
              ))}
            </ul>
          ) : (
            <p className="px-3 pb-2 text-[10.5px] text-white/30">
              Tamamlanan seri yok.
            </p>
          )}
        </section>
      </div>

      {tournaments.length > 0 && (
        <section className="border-t border-white/[0.08] pt-1.5">
          <h3 className="eyebrow px-3 py-1.5">Turnuvalar</h3>
          <ul className="grid gap-0.5 sm:grid-cols-2">
            {tournaments.map((tournament) => (
              <TournamentRow
                key={`${tournament.name}-${tournament.status}`}
                tournament={tournament}
              />
            ))}
          </ul>
        </section>
      )}

      <p className="purpose px-3">
        GRID Central Data skor taşımaz; tamamlanan seride skor yoksa gösterilmez.
        Bu seriler diğer kaynaklarla aynı tekilleştirmeye girer.
      </p>
    </div>
  );
}
