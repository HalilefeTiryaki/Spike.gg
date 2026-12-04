import type { Metadata } from "next";
import { Header } from "@/components/Header";
import { Leaderboard } from "@/components/Leaderboard";
import { MatchCard } from "@/components/MatchCard";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import { SearchBox } from "@/components/SearchBox";
import { TeamList } from "@/components/TeamList";
import { TournamentList } from "@/components/TournamentList";
import {
  toMatchView,
  toPlayerRow,
  toTeamSummary,
  toTournamentView,
} from "@/lib/view";
import { slugify } from "@/services/aggregator/normalize";
import { fetchAggregatedEsportsData } from "@/services/aggregator";

export const revalidate = 120;

export const metadata: Metadata = {
  title: "Arama — SPIKE.gg",
  description: "Oyuncu, takım, turnuva ve maç adıyla arama.",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = (q ?? "").trim();
  const data = await fetchAggregatedEsportsData();
  const key = slugify(query);
  const liveCount = data.matches.filter((match) => match.status === "LIVE").length;

  /* Eşleştirme aksansız/küçük harfli anahtar üzerinden yapılır. */
  const hit = (...fields: (string | undefined)[]): boolean =>
    key.length > 0 &&
    fields.some((field) => (field ? slugify(field).includes(key) : false));

  const players = query
    ? data.players
        .filter((player) =>
          hit(player.ign, player.team?.name, player.team?.tag),
        )
        .map(toPlayerRow)
    : [];

  const teams = query
    ? data.teams
        .filter((team) => hit(team.name, team.tag))
        .map(toTeamSummary)
    : [];

  const tournaments = query
    ? data.tournaments
        .filter((tournament) => hit(tournament.name, tournament.stage))
        .map(toTournamentView)
    : [];

  const matches = query
    ? data.matches
        .filter((match) =>
          hit(
            match.teamA.name,
            match.teamB.name,
            match.teamA.tag,
            match.teamB.tag,
            match.tournament.name,
          ),
        )
        .map((match) => toMatchView(match))
    : [];

  const total = players.length + teams.length + tournaments.length + matches.length;

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} query={query} />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="Arama"
          title={query ? `"${query}"` : "Ara"}
          purpose="Oyuncu, takım, turnuva ve maç adlarında aksan/büyük-küçük harf farkı gözetmeden arar; sonuçlar toplanan gerçek veriden gelir."
          aside={
            query ? <span className="chip">{total} sonuç</span> : undefined
          }
        />

        <div className="mt-4">
          <SearchBox query={query} autoFocus />
        </div>

        {query.length === 0 ? (
          <div className="card mt-5">
            <EmptyNote>
              Aramak için bir oyuncu, takım, turnuva veya maç adı yaz — örn.
              &quot;MIR&quot;, &quot;CGN Esports&quot; veya &quot;Hals&quot;.
            </EmptyNote>
          </div>
        ) : total === 0 ? (
          <div className="card mt-5">
            <EmptyNote>
              &quot;{query}&quot; ile eşleşen kayıt yok. Kısaltmayı veya takım
              etiketini dene (örn. &quot;G2&quot;, &quot;SEN&quot;).
            </EmptyNote>
          </div>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
            {players.length > 0 && (
              <Panel
                title="Oyuncular"
                count={players.length}
                aside="Oyuncu"
                purpose="IGN, takım adı veya takım etiketiyle eşleşen oyuncular."
              >
                <Leaderboard rows={players} />
              </Panel>
            )}

            {teams.length > 0 && (
              <Panel
                title="Takımlar"
                count={teams.length}
                aside="Takım"
                purpose="Ad veya etiketle eşleşen takımlar; maç sayıları veri setinden."
              >
                <TeamList teams={teams} />
              </Panel>
            )}

            {tournaments.length > 0 && (
              <Panel
                title="Turnuvalar"
                count={tournaments.length}
                aside="Turnuva"
                purpose="Ad veya tur bilgisiyle eşleşen turnuvalar."
              >
                <TournamentList tournaments={tournaments} />
              </Panel>
            )}

            {matches.length > 0 && (
              <Panel
                title="Maçlar"
                count={matches.length}
                aside="Maç"
                purpose="Takım adı/etiketi veya turnuva adıyla eşleşen maçlar."
              >
                <div className="space-y-2">
                  {matches.map((match) => (
                    <MatchCard key={match.id} match={match} />
                  ))}
                </div>
              </Panel>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
