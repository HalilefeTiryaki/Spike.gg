import type { ReactNode } from "react";

/** Panel: başlığın altında tek satırlık `purpose` taşır. */
export function Panel({
  title,
  count,
  aside,
  purpose,
  children,
}: {
  title: string;
  count?: number;
  aside?: string;
  purpose: string;
  children: ReactNode;
}) {
  return (
    <section className="card">
      <header className="card-head">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-white">
              {title}
            </h2>
            {typeof count === "number" && (
              <span title={`${count} kayıt`} className="num text-[11px] text-white/35">
                {count}
              </span>
            )}
          </div>
          <p className="purpose mt-1">{purpose}</p>
        </div>
        {aside && <span className="eyebrow shrink-0">{aside}</span>}
      </header>
      <div className="px-2.5 pb-2.5">{children}</div>
    </section>
  );
}

/** Panel/veri boşken neden boş olduğunu söyleyen not. */
export function EmptyNote({ children }: { children: ReactNode }) {
  return (
    <p className="px-3 py-7 text-center text-[11.5px] leading-relaxed text-white/35">
      {children}
    </p>
  );
}
