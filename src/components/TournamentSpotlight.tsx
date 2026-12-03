import Link from "next/link";
import { FEATURED_TOURNAMENT as T } from "@/lib/mock-data";
import { SoonHint } from "./SoonHint";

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
      <div className="num mt-1 text-[16px] text-white">{value}</div>
    </div>
  );
}

export function TournamentSpotlight() {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <span className="eyebrow">{T.eyebrow}</span>
        <span
          title="Turnuvanın o anki turu"
          className="text-[11px] text-white/40"
        >
          {T.stage}
        </span>
      </div>

      <h2 className="mt-3 text-[27px] font-extrabold leading-[0.95] tracking-[-0.03em] text-white sm:text-[33px]">
        {T.name}
      </h2>
      <p className="mt-2 text-[12px] text-white/45">
        <span title="Ev sahibi şehir">{T.location}</span>{" "}
        <span className="text-white/20">·</span>{" "}
        <span title="Turnuva tarih aralığı">{T.dates}</span>
      </p>

      <p className="purpose mt-2.5">
        Sezonun en büyük turnuvası: ödül havuzu, takım sayısı ve eleme yolu.
      </p>

      <div className="mt-4 flex flex-wrap items-end justify-between gap-4 border-t border-white/[0.08] pt-4">
        <div title="Şampiyonun alacağı toplam ödül">
          <div className="eyebrow">Ödül havuzu</div>
          <div className="num mt-1 text-[26px] text-white sm:text-[32px]">
            {T.prizePool}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/bracket"
            title="Çift eleme bracket'ini aç"
            className="rounded-full bg-accent px-4 py-2 text-[12px] font-bold text-white transition hover:bg-accent-soft"
          >
            Bracket
          </Link>
          <button
            type="button"
            disabled
            title="Takım bazlı turnuva istatistikleri yakında"
            className="ghost-button cursor-not-allowed opacity-70"
          >
            Turnuva istatistikleri
            <SoonHint />
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-3">
        <Stat
          label="Takım"
          value={String(T.teams)}
          purpose="Turnuvaya katılan takım sayısı"
        />
        <Stat
          label="Oynanan maç"
          value={String(T.matchesPlayed)}
          purpose="Şu ana kadar oynanan maç sayısı"
        />
        <Stat
          label="Harita havuzu"
          value={String(T.mapsInPool)}
          purpose="Turnuvada oynanabilen harita sayısı"
        />
      </div>
    </section>
  );
}
