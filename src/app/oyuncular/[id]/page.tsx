import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AgentBadge, PlayerAvatar, TeamBadge } from "@/components/Badges";
import { Header } from "@/components/Header";
import { HighlightReel } from "@/components/HighlightReel";
import { EmptyNote, Panel } from "@/components/Panel";
import { BackHome, PageIntro } from "@/components/PageIntro";
import { agentIcon, playerPhoto, teamLogo } from "@/lib/assets";
import { findPlayer, findTeam } from "@/lib/detail";
import { toPlayerRow } from "@/lib/view";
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
  const player = findPlayer(data, id);

  return player
    ? {
        title: `${player.ign} — SPIKE.gg`,
        description: `${player.ign} oyuncu profili: rating, ACS, K/D, ajan havuzu ve klipler.`,
      }
    : { title: "Oyuncu — SPIKE.gg" };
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

export default async function PlayerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const data = await fetchAggregatedEsportsData();
  const player = findPlayer(data, id);
  if (!player) notFound();

  const view = toPlayerRow(player);
  const liveCount = data.matches.filter((match) => match.status === "LIVE").length;
  const team = player.team ? findTeam(data, player.team.id) : undefined;
  const videos = await searchHighlightVideos(clipQuery(player.ign), 4);

  return (
    <div className="min-h-screen">
      <Header liveCount={liveCount} active="/oyuncular" />

      <main className="shell py-6 lg:py-8">
        <BackHome />

        <PageIntro
          eyebrow="Oyuncu"
          title={player.ign}
          purpose="Rating, ACS ve K/D kaynağın istatistik tablosundan; ajan havuzu oyuncunun oynadığı ajanların seçim paylarıdır. Fotoğraf kaynaktan gelir."
          aside={
            <span className="flex items-center gap-2.5">
              <PlayerAvatar
                ign={player.ign}
                src={view.photoUrl ?? playerPhoto(player.ign)}
              />
              {player.country && <span className="chip">{player.country}</span>}
              {player.team && (
                <span className="chip" title={`Takım: ${player.team.name}`}>
                  {player.team.tag}
                </span>
              )}
            </span>
          }
        />

        <section className="card mt-5 p-5">
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat
              label="Rating"
              value={view.rating.toFixed(2)}
              purpose="Kaynağın verdiği performans puanı"
            />
            <Stat
              label="ACS"
              value={view.acs.toFixed(0)}
              purpose="Raunt başına ortalama savaş puanı"
            />
            <Stat
              label="K/D"
              value={view.kd.toFixed(2)}
              purpose="Öldürme / ölme oranı"
            />
            <Stat
              label="Harita"
              value={player.maps ? String(player.maps) : "—"}
              purpose="Kaynağın saydığı oynanan harita sayısı"
            />
          </div>

          <div className="mt-4 grid grid-cols-2 gap-4 border-t border-white/[0.08] pt-4 sm:grid-cols-4">
            <Stat
              label="KAST"
              value={player.kast ? `${Math.round(player.kast * 100)}%` : "—"}
              purpose="Öldürme, asist, takas veya hayatta kalma yüzdesi"
            />
            <Stat
              label="ADR"
              value={player.adr ? player.adr.toFixed(0) : "—"}
              purpose="Raunt başına ortalama hasar"
            />
            <Stat
              label="HS"
              value={
                player.hsPercent
                  ? `${Math.round(player.hsPercent * 100)}%`
                  : "—"
              }
              purpose="Kafadan vuruş yüzdesi"
            />
            <Stat
              label="Raunt"
              value={player.rounds ? String(player.rounds) : "—"}
              purpose="Kaynağın saydığı oynanan raunt sayısı"
            />
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.08] pt-3 text-[11px] text-white/40">
            <span>
              Kaynak: <span className="text-white/70">{player.sources.join(" + ")}</span>
              {view.role ? ` · ${view.role}` : ""}
            </span>
            {player.sourceUrl && (
              <a
                href={player.sourceUrl}
                target="_blank"
                rel="noreferrer"
                title="Oyuncuyu kaynağında aç"
                className="ghost-button transition hover:border-white/25 hover:text-white"
              >
                Kaynakta aç →
              </a>
            )}
          </div>
        </section>

        <div className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
          <div className="space-y-5">
            <Panel
              title="Ajan havuzu"
              count={player.agents.length}
              aside="Seçim"
              purpose="Oyuncunun kaynakta görünen ajanları ve seçim payları — yüzde, oynadığı maçlardaki tercih oranıdır."
            >
              {player.agents.length > 0 ? (
                <ul className="space-y-0.5">
                  {player.agents.map((agent) => (
                    <li
                      key={agent.name}
                      title={`${agent.name}: ${Math.round(agent.pickRate * 100)}% seçim`}
                      className="flex items-center gap-2.5 rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
                    >
                      <AgentBadge
                        name={agent.name}
                        src={agent.iconUrl ?? agentIcon(agent.name)}
                        size="sm"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[12.5px] text-white/85">
                          {agent.name}
                        </span>
                        <span className="stat-bar mt-1 block h-[3px]">
                          <span
                            className="block h-full rounded-full bg-white/25"
                            style={{
                              width: `${Math.min(100, agent.pickRate * 100)}%`,
                            }}
                          />
                        </span>
                      </span>
                      <span className="num shrink-0 text-[12px] text-white/70">
                        {Math.round(agent.pickRate * 100)}%
                      </span>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyNote>
                  Ajan havuzu kaynağın istatistik satırında yok.
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="Oyuncu klipleri"
              count={videos.length}
              aside="YouTube"
              purpose="Oyuncu adıyla YouTube aramasında bulunan klipler; video kimlikleri arama sonucundan gelir."
            >
              <HighlightReel
                videos={videos}
                query={clipQuery(player.ign)}
                emptyNote="Bu oyuncu için YouTube aramasında video bulunamadı."
              />
            </Panel>
          </div>

          <div className="space-y-5">
            <Panel
              title="Takım"
              count={team ? 1 : 0}
              aside="Kadro"
              purpose="Oyuncunun kaynakta görünen takımı; kadro listesi kaynak vermediği için gösterilmez, takım sayfası maçlardan kurulur."
            >
              {player.team ? (
                <div className="px-3 py-2">
                  <Link
                    href={`/takimlar/${encodeURIComponent(player.team.id)}`}
                    title={`${player.team.name} takım detayı`}
                    className="flex items-center gap-2.5 rounded-lg py-1 transition hover:text-white"
                  >
                    <TeamBadge
                      team={{
                        name: player.team.name,
                        tag: player.team.tag,
                        logoUrl: player.team.logoUrl,
                      }}
                      src={teamLogo(player.team.tag)}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[12.5px] font-medium text-white/85">
                        {player.team.name}
                      </span>
                      <span className="block text-[10px] uppercase tracking-[0.14em] text-white/35">
                        {player.team.tag}
                        {team ? ` · ${team.matches} maç` : ""}
                      </span>
                    </span>
                    <span className="text-white/25" aria-hidden>
                      →
                    </span>
                  </Link>

                  {team && (
                    <p className="mt-2 text-[10.5px] leading-relaxed text-white/35">
                      Takımın veri setindeki kaydı: {team.wins}G – {team.losses}M
                      {" "}({team.matches} maç).
                    </p>
                  )}
                </div>
              ) : (
                <EmptyNote>
                  Kaynağın istatistik satırında takım bilgisi yok.
                </EmptyNote>
              )}
            </Panel>

            <Panel
              title="Veri"
              count={player.sources.length}
              aside="Kaynak"
              purpose="Oyuncu satırının hangi kaynaklardan birleştiği; bilinmeyen alanlar boş bırakılır, uydurulmaz."
            >
              <div className="px-3 pb-3 pt-1 text-[11.5px] leading-relaxed text-white/45">
                <p>
                  Kaynaklar:{" "}
                  <span className="text-white/75">
                    {player.sources.join(" + ")}
                  </span>
                </p>
                <p className="mt-1">
                  En çok oynadığı ajan:{" "}
                  <span className="text-white/75">{view.agent}</span>
                  {view.role ? ` (${view.role})` : ""}
                </p>
                <p className="mt-2 text-[10.5px] text-white/30">
                  Oyuncu fotoğrafı ve ajan ikonları kaynaktan gelir; kaynak
                  vermezse harf/renk yer tutucusu görünür.
                </p>
              </div>
            </Panel>
          </div>
        </div>
      </main>
    </div>
  );
}
