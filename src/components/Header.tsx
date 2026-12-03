import Link from "next/link";
import { SoonHint } from "./SoonHint";

/**
 * Üst çubuk: her bağlantı nereye gittiğini `title` ile söyler, aktif sekme
 * ince vurgu çizgisiyle işaretlenir. Işıma/blur yok.
 */

const NAV: { label: string; purpose: string; href?: string }[] = [
  {
    label: "Canlı",
    purpose: "Şu an oynanan maçların skoru ve harita durumu",
    href: "/",
  },
  { label: "Maçlar", purpose: "Maç takvimi, sonuçlar ve maç detayları" },
  { label: "Turnuvalar", purpose: "Turnuva listesi, ödül havuzu ve bracket" },
  { label: "Takımlar", purpose: "Takım kadroları, logolar ve form durumu" },
  { label: "Oyuncular", purpose: "Oyuncu profilleri, rating ve metrikler" },
  {
    label: "İstatistikler",
    purpose: "Ajan/harita meta oranları ve lig karşılaştırmaları",
  },
];

function LivePill({ count }: { count: number }) {
  return (
    <span
      title={`Şu an ${count} maç canlı oynanıyor`}
      className="inline-flex shrink-0 items-center gap-2 rounded-full border border-accent/35 bg-accent/10 px-2.5 py-1 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/85"
    >
      <span className="h-1.5 w-1.5 rounded-full bg-accent" />
      {count} canlı
    </span>
  );
}

export function Header({ liveCount }: { liveCount: number }) {
  return (
    <header className="sticky top-0 z-40 border-b border-white/[0.08] bg-void-950/85 backdrop-blur-xl">
      <div className="shell flex h-[68px] items-center gap-5">
        <Link
          href="/"
          title="SPIKE.gg — canlı espor skorları ana sayfa"
          className="flex shrink-0 items-center gap-2.5"
        >
          <span className="grid h-8 w-8 place-items-center rounded-md bg-white text-[14px] font-black text-void-950">
            S
          </span>
          <span className="text-[17px] font-extrabold tracking-[-0.02em] text-white">
            SPIKE<span className="text-accent">.gg</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-0.5 lg:flex">
          {NAV.map((item) =>
            item.href ? (
              <Link
                key={item.label}
                href={item.href}
                title={item.purpose}
                className="nav-link nav-link-active"
              >
                {item.label}
                <span className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-accent" />
              </Link>
            ) : (
              <span
                key={item.label}
                aria-disabled="true"
                title={`${item.purpose} — yakında`}
                className="nav-link cursor-default"
              >
                {item.label}
              </span>
            ),
          )}
          <span className="ml-1.5">
            <SoonHint />
          </span>
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <label
            title="Arama yakında: oyuncu, takım veya turnuva adıyla arayın"
            className="hidden cursor-not-allowed items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-3.5 py-1.5 text-[13px] text-white/40 md:flex"
          >
            <svg
              viewBox="0 0 24 24"
              className="h-4 w-4"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              aria-hidden
            >
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.5-3.5" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              disabled
              placeholder="Oyuncu, takım ara"
              className="w-40 bg-transparent text-white/60 outline-none placeholder:text-white/30"
            />
          </label>

          <LivePill count={liveCount} />
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto border-t border-white/[0.08] px-4 py-2 lg:hidden">
        {NAV.map((item) =>
          item.href ? (
            <Link
              key={item.label}
              href={item.href}
              title={item.purpose}
              className="nav-link nav-link-active shrink-0 whitespace-nowrap"
            >
              {item.label}
            </Link>
          ) : (
            <span
              key={item.label}
              aria-disabled="true"
              title={`${item.purpose} — yakında`}
              className="nav-link shrink-0 cursor-default whitespace-nowrap"
            >
              {item.label}
            </span>
          ),
        )}
        <span className="ml-1.5 shrink-0">
          <SoonHint />
        </span>
      </div>
    </header>
  );
}
