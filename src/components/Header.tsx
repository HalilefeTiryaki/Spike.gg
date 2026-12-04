import Link from "next/link";
import { SearchBox } from "./SearchBox";

/**
 * Üst çubuk: tüm bölümler gerçek sayfalara gider, aktif sayfa ince vurgu
 * çizgisiyle işaretlenir. Arama kutusu oyuncu, takım ve turnuva adıyla
 * `/ara` sayfasına gider. Işıma/blur yok.
 */

const NAV: { label: string; purpose: string; href: string }[] = [
  {
    label: "Canlı",
    purpose: "Şu an oynanan maçların skoru ve harita durumu",
    href: "/",
  },
  {
    label: "Maçlar",
    purpose: "Yaklaşan, canlı ve tamamlanan bütün maçlar",
    href: "/maclar",
  },
  {
    label: "Turnuvalar",
    purpose: "Turnuva listesi, durumları ve maç/takım sayıları",
    href: "/turnuvalar",
  },
  {
    label: "Takımlar",
    purpose: "Takım logoları, maç sayısı ve galibiyet/mağlubiyet",
    href: "/takimlar",
  },
  {
    label: "Oyuncular",
    purpose: "Oyuncu profilleri, rating ve metrikler",
    href: "/oyuncular",
  },
  {
    label: "İstatistikler",
    purpose: "Ajan meta oranları, rol dağılımı ve oyuncu liderleri",
    href: "/istatistikler",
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

function NavLink({
  item,
  active,
  dense = false,
}: {
  item: (typeof NAV)[number];
  active?: string;
  dense?: boolean;
}) {
  const isActive = item.href === active;

  return (
    <Link
      href={item.href}
      title={item.purpose}
      aria-current={isActive ? "page" : undefined}
      className={`nav-link ${isActive ? "nav-link-active" : ""} ${
        dense ? "shrink-0 whitespace-nowrap" : ""
      }`}
    >
      {item.label}
      {isActive && (
        <span className="absolute inset-x-3 -bottom-px h-[2px] rounded-full bg-accent" />
      )}
    </Link>
  );
}

export function Header({
  liveCount,
  active,
  query,
}: {
  liveCount: number;
  /** Aktif sayfanın yolu (örn. "/maclar"). */
  active?: string;
  /** Arama sayfasında kutuyu dolu tutmak için. */
  query?: string;
}) {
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

        <nav className="hidden items-center gap-0.5 xl:flex">
          {NAV.map((item) => (
            <NavLink key={item.href} item={item} active={active} />
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-3">
          <SearchBox query={query} compact />

          <Link
            href="/ara"
            title="Oyuncu, takım veya turnuva ara"
            className="nav-link md:hidden"
          >
            Ara
          </Link>

          <LivePill count={liveCount} />
        </div>
      </div>

      <div className="flex items-center gap-1 overflow-x-auto border-t border-white/[0.08] px-4 py-2 xl:hidden">
        {NAV.map((item) => (
          <NavLink key={item.href} item={item} active={active} dense />
        ))}
      </div>
    </header>
  );
}
