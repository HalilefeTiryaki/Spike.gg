import type { TournamentView } from "@/lib/view";
import { tournamentStatusLabel } from "@/lib/view";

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
      <div className="num mt-1 text-[26px] text-white sm:text-[32px]">{value}</div>
    </div>
  );
}

export function TournamentSpotlight({
  tournament,
}: {
  tournament: TournamentView;
}) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow truncate">Öne çıkan turnuva</span>
        <span
          title="Turnuvanın toplanan veriye göre durumu"
          className="shrink-0 text-[11px] text-white/40"
        >
          {tournamentStatusLabel(tournament.status)}
          {tournament.datesLabel ? ` · ${tournament.datesLabel}` : ""}
        </span>
      </div>

      <div className="mt-3 flex items-start gap-3.5">
        <span
          title={`${tournament.name} logosu`}
          className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-lg border border-white/[0.12] bg-white/[0.92] p-1"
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

        <div className="min-w-0">
          <h2 className="text-[24px] font-extrabold leading-[1.02] tracking-[-0.03em] text-white sm:text-[30px]">
            {tournament.name}
          </h2>
          {tournament.stage && (
            <p className="mt-1.5 truncate text-[12px] text-white/45">
              {tournament.stage}
            </p>
          )}
        </div>
      </div>

      <p className="purpose mt-2.5">
        Toplanan maçların en yoğun olduğu turnuva: takım ve maç sayısı doğrudan
        veri setinden, ad ve görsel kaynaktan gelir.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-3 border-t border-white/[0.08] pt-4">
        <Stat
          label="Takım"
          value={String(tournament.teamCount)}
          purpose="Veri setinde bu turnuvada görülen farklı takım sayısı"
        />
        <Stat
          label="Maç"
          value={String(tournament.matchCount)}
          purpose="Veri setinde bu turnuvaya ait maç sayısı"
        />
      </div>

      {tournament.href && (
        <a
          href={tournament.href}
          target="_blank"
          rel="noreferrer"
          title={`Turnuvayı ${tournament.sourceLabel} üzerinde aç`}
          className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[12px] font-bold text-white transition hover:bg-accent-soft"
        >
          Turnuvayı kaynakta aç
          <span aria-hidden>→</span>
        </a>
      )}
    </section>
  );
}
