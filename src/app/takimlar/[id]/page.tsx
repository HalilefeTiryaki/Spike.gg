import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamBadge } from "@/components/Badges";
import { Header } from "@/components/Header";
import { HighlightReel } from "@/components/HighlightReel";
import { MatchCard } from "@/components/MatchCard";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import { findTeam, teamMatches } from "@/lib/detail";
import { teamLogo } from "@/lib/assets";
import { toMatchView, toTeamSummary } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";
import { clipQuery, searchHighlightVideos } from "@/services/highlights";

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await fetchAggregatedEsportsData();
  const team = findTeam(data, id);

  return team
    ? {
        title: `${team.name} — SPIKE.gg`,
        description: `${team.name} takım detayı: maç geçmişi, galibiyet/mağlubiyet, kazanma oranı ve klipler.`,
      }
    : { title: "Takım — SPIKE.gg" };
}

function Stat({
  label,
  value,
  purpose,
}: {
  label: string;
  value: string;
  purpose: string;
}) {
  return (
    <div title={purpose}>
      <div className="eyebrow">{label}</div>
      <div className="num mt-1 text-[22px] text-white sm:text-[26px]">{value}</div>
    </div>
  );
}

export default async function TeamDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await fetchAggregatedEsportsData();
  const team = findTeam(data, id);
  if (!team) notFound();

  const view = toTeamSummary(team);
  const liveCount = data.matches.filter((match) => match.status === "LIVE").length;
  const matches = teamMatches(data, id);
  const completed = matches.filter((match) => match.status === "COMPLETED");
  const upcoming = matches.filter((match) => match.status === "UPCOMING");
  const live = matches.filter((match) => match.status === "LIVE");

  /* Son form: en yeni 5 tamamlanan maçın kazanma/kaybetme sonucu. */
  const form = completed.slice(0, 5).map((match) => {
    const isA = match.teamA.id === id;
    const own = isA ? match.scoreA : match.scoreB;
    const opponent = isA ? match.scoreB : match.scoreA;

    return {
      id: match.id,
      win: own > opponent,
      score: `${own}–${opponent}`,
      rival: isA ? match.teamB.tag : match.teamA.tag,
    };
  });

  /* Takımın turnuvaları — maçlardan sayılır. */
  const tournaments = new Map<
    string,
    { id: string; name: string; matches: number }
  >();
  for (const match of matches) {
    const entry = tournaments.get(match.tournament.id) ?? {
      id: match.tournament.id,
      name: match.tournament.name,
      matches: 0,
    };
    entry.matches += 1;
    tournaments.set(match.tournament.id, entry);
  }

  const videos = await searchHighlightVideos(clipQuery(team.name), 4);
  const ordered = [...live, ...upcoming, ...completed.slice(0, 10)].map(
    toMatchView,
  );

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/takimlar" />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="Takım"
          title={team.name}
          purpose="Maç geçmişi, galibiyet/mağlubiyet ve kazanma oranı toplanan maçlardan sayılır; logo kaynağın verdiği adresten gelir."
          aside={
            <span className="flex items-center gap-2">
              <TeamBadge
                team={{ name: team.name, tag: team.tag, logoUrl: team.logoUrl }}
                src={teamLogo(team.tag)}
                size="lg"
              />
              <span className="chip">{team.tag}</span>
            </span>
          }
        />

        <section className="card mt-5 p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat
              label="Maç"
              value={String(view.matches)}
              purpose="Veri setindeki bu takımın maç sayısı"
            />
            <Stat
              label="Galibiyet – Mağlubiyet"
              value={`${view.wins} – ${view.losses}`}
              purpose="Yalnızca tamamlanan ve skoru olan maçlar sayılır"
            />
            <Stat
              label="Kazanma"
              value={
                view.wins + view.losses > 0
                  ? `${Math.round(view.winRate * 100)}%`
                  : "—"
              }
              purpose="Tamamlanan maçlarda kazanma oranı"
            />
            <Stat
              label="Son maç"
              value={view.lastPlayedLabel ?? "—"}
              purpose="Veri setindeki en son maçın günü"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/[0.08] pt-3">
            <span className="eyebrow">Son form</span>
            {form.length > 0 ? (
              form.map((entry) => (
                <Link
                  key={entry.id}
                  href={`/mac/${encodeURIComponent(entry.id)}`}
                  title={`${entry.win ? "Galibiyet" : "Mağlubiyet"} — ${entry.rival} ${entry.score}`}
                  className={`rounded px-2 py-1 text-[10px] font-bold uppercase tracking-[0.1em] transition ${
                    entry.win
                      ? "bg-win/15 text-win hover:bg-win/25"
                      : "bg-loss/15 text-loss hover:bg-loss/25"
                  }`}
                >
                  {entry.win ? "G" : "M"} {entry.score}
                </Link>
              ))
            ) : (
              <span className="text-[11px] text-white/30">
                Tamamlanan maç yok.
              </span>
            )}
            <span className="ml-auto text-[10.5px] text-white/30">
              {view.sourceLabel}
            </span>
          </div>
        </section>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <Panel
              title="Maçlar"
              count={ordered.length}
              aside="Program"
              purpose="Canlı, yaklaşan ve son oynanan maçlar; her kart maç detayına gider."
            >
              {ordered.length > 0 ? (
                <div className="space-y-2">
                  {ordered.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              ) : (
                <EmptyNote>Bu takımın maçı veri setinde yok.</EmptyNote>
              )}
            </Panel>
          </div>

          <div className="space-y-5">
            <Panel
              title="Turnuvalar"
              count={tournaments.size}
              aside="Katılım"
              purpose="Takımın veri setinde maç oynadığı turnuvalar — maç sayısıyla."
            >
              {tournaments.size > 0 ? (
                <ul className="space-y-0.5">
                  {[...tournaments.values()]
                    .sort((a, b) => b.matches - a.matches)
                    .map((tournament) => (
                      <li key={tournament.id}>
                        <Link
                          href={`/turnuvalar/${encodeURIComponent(tournament.id)}`}
                          title={`${tournament.name} turnuva detayı`}
                          className="flex items-center gap-2 rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
                        >
                          <span className="min-w-0 flex-1 truncate text-[12px] text-white/85">
                            {tournament.name}
                          </span>
                          <span className="num shrink-0 text-[11px] text-white/40">
                            {tournament.matches} maç
                          </span>
                        </Link>
                      </li>
                    ))}
                </ul>
              ) : (
                <EmptyNote>Turnuva bilgisi maçlardan üretilir.</EmptyNote>
              )}
            </Panel>

            <Panel
              title="Takım klipleri"
              count={videos.length}
              aside="YouTube"
              purpose="Takım adıyla YouTube aramasında bulunan klipler/özetler; video kimlikleri arama sonucundan gelir."
            >
              <HighlightReel
                videos={videos}
                query={clipQuery(team.name)}
                emptyNote="Bu takım için YouTube aramasında video bulunamadı."
              />
            </Panel>
          </div>
        </div>
      </main>
    </div>
  );
}
