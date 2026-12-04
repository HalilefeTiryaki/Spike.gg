import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TeamBadge } from "@/components/Badges";
import { Header } from "@/components/Header";
import { MatchCard } from "@/components/MatchCard";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import { teamLogo } from "@/lib/assets";
import { resolveTournament, tournamentTeams } from "@/lib/detail";
import { toMatchView, toTournamentView, tournamentStatusLabel } from "@/lib/view";
import { fetchAggregatedEsportsData } from "@/services/aggregator";
import type { UnifiedMatch } from "@/types/esports";

export const revalidate = 120;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const data = await fetchAggregatedEsportsData();
  const resolved = resolveTournament(data, id);

  return resolved
    ? {
        title: `${resolved.tournament.name} — SPIKE.gg`,
        description: `${resolved.tournament.name}: turlar, maçlar ve takımlar.`,
      }
    : { title: "Turnuva — SPIKE.gg" };
}

/** Maçları turnuva turuna göre gruplar (tur yoksa tek grup). */
function groupByStage(matches: UnifiedMatch[]): {
  stage: string;
  matches: UnifiedMatch[];
}[] {
  const groups = new Map<string, UnifiedMatch[]>();

  for (const match of matches) {
    const stage = match.tournament.stage?.trim() || "Maç programı";
    const existing = groups.get(stage);
    if (existing) existing.push(match);
    else groups.set(stage, [match]);
  }

  return [...groups.entries()]
    .map(([stage, rows]) => ({ stage, matches: rows }))
    .sort((a, b) => b.matches.length - a.matches.length);
}

export default async function TournamentDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await fetchAggregatedEsportsData();
  const resolved = resolveTournament(data, id);
  if (!resolved) notFound();

  const { tournament, matches } = resolved;
  const view = toTournamentView(tournament);
  const liveCount = data.matches.filter((match) => match.status === "LIVE").length;
  const teams = tournamentTeams(matches);
  const stages = groupByStage(matches);

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/turnuvalar" />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="Turnuva"
          title={tournament.name}
          purpose="Turnuvanın maçları turlara göre gruplanır; takım ve maç sayıları yalnızca toplanan maçlardan sayılır. Ad ve görsel kaynaktan gelir."
          aside={
            <span className="flex items-center gap-2">
              {tournament.logoUrl && (
                <span className="grid h-11 w-11 place-items-center overflow-hidden rounded-lg border border-white/[0.12] bg-white/[0.92] p-1">
                  <img
                    src={tournament.logoUrl}
                    alt=""
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-contain"
                  />
                </span>
              )}
              <span className="chip">{tournamentStatusLabel(view.status)}</span>
            </span>
          }
        />

        <section className="card mt-5 p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div title="Veri setindeki maç sayısı">
              <div className="eyebrow">Maç</div>
              <div className="num mt-1 text-[22px] text-white sm:text-[26px]">
                {view.matchCount}
              </div>
            </div>
            <div title="Veri setinde görülen farklı takım sayısı">
              <div className="eyebrow">Takım</div>
              <div className="num mt-1 text-[22px] text-white sm:text-[26px]">
                {view.teamCount}
              </div>
            </div>
            <div title="Veri setindeki maç tarih aralığı">
              <div className="eyebrow">Tarih</div>
              <div className="mt-1 text-[15px] font-semibold text-white">
                {view.datesLabel ?? "—"}
              </div>
            </div>
            <div title="Turnuvanın toplanan veriye göre durumu">
              <div className="eyebrow">Durum</div>
              <div className="mt-1 text-[15px] font-semibold text-white">
                {tournamentStatusLabel(view.status)}
              </div>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-[11px] text-white/40">
            <span className="min-w-0 truncate">
              {tournament.stage ? `${tournament.stage} · ` : ""}
              Kaynak: <span className="text-white/70">{view.sourceLabel}</span>
            </span>
            {view.href && (
              <a
                href={view.href}
                target="_blank"
                rel="noreferrer"
                title="Turnuvayı kaynağında aç"
                className="ghost-button transition hover:border-white/25 hover:text-white"
              >
                Kaynakta aç →
              </a>
            )}
          </div>
        </section>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            {stages.length > 0 ? (
              stages.map((group) => (
                <Panel
                  key={group.stage}
                  title={group.stage}
                  count={group.matches.length}
                  aside="Tur"
                  purpose="Bu turdaki maçlar — durum, skor ve format kaynağın verdiği bilgidir."
                >
                  <div className="space-y-2">
                    {group.matches.map((match) => (
                      <MatchCard key={match.id} match={toMatchView(match)} />
                    ))}
                  </div>
                </Panel>
              ))
            ) : (
              <Panel
                title="Maçlar"
                count={0}
                aside="Tur"
                purpose="Turnuvanın maçları kaynaktan geldiğinde burada turlara göre listelenir."
              >
                <EmptyNote>Bu turnuvanın maçı veri setinde yok.</EmptyNote>
              </Panel>
            )}
          </div>

          <div className="space-y-5">
            <Panel
              title="Takımlar"
              count={teams.length}
              aside="Katılım"
              purpose="Bu turnuvada maç oynayan takımlar, maç sayısına göre; galibiyet/mağlubiyet tamamlanan maçlardan."
            >
              {teams.length > 0 ? (
                <ul className="space-y-0.5">
                  {teams.map((team) => (
                    <li key={team.id}>
                      <Link
                        href={`/takimlar/${encodeURIComponent(team.id)}`}
                        title={`${team.name} takım detayı`}
                        className="flex items-center gap-2.5 rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
                      >
                        <TeamBadge
                          team={{
                            name: team.name,
                            tag: team.tag,
                            logoUrl: team.logoUrl,
                          }}
                          src={teamLogo(team.tag)}
                        />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[12.5px] text-white/85">
                            {team.name}
                          </span>
                          <span className="block text-[10.5px] text-white/35">
                            {team.matches} maç · {team.wins}G – {team.losses}M
                          </span>
                        </span>
                        <span className="text-white/25" aria-hidden>
                          →
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyNote>Takım listesi maçlardan kurulur.</EmptyNote>
              )}
            </Panel>
          </div>
        </div>
      </main>
    </div>
  );
}
