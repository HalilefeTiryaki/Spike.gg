import type { ReactNode } from "react";
import Link from "next/link";

/** Sayfa başlığı: eyebrow + başlık + tek satırlık `purpose`; sağda isteğe bağlı özet. */
export function PageIntro({
  eyebrow,
  title,
  purpose,
  aside,
}: {
  eyebrow: string;
  title: string;
  purpose: string;
  aside?: ReactNode;
}) {
  return (
    <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0">
        <span className="eyebrow">{eyebrow}</span>
        <h1 className="mt-2 text-[26px] font-extrabold leading-none tracking-[-0.03em] text-white sm:text-[34px]">
          {title}
        </h1>
        <p className="purpose mt-2 max-w-[78ch]">{purpose}</p>
      </div>
      {aside && <div className="shrink-0">{aside}</div>}
    </header>
  );
}

/** Alt sayfalardan ana sayfaya dönüş bağlantısı. */
export function BackHome() {
  return (
    <Link
      href="/"
      title="Canlı skorların olduğu ana sayfaya dön"
      className="text-[12px] text-white/40 transition hover:text-white"
    >
      ← Ana sayfa
    </Link>
  );
}
