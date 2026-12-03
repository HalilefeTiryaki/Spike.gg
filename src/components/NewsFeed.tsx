import { NEWS } from "@/lib/mock-data";
import { SoonHint } from "./SoonHint";

/** Haber akışı: kadro ve meta değişikliklerini maç öncesi bağlam için toplar. */
export function NewsFeed() {
  return (
    <section className="card">
      <header className="card-head">
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <h2 className="text-[13px] font-bold uppercase tracking-[0.16em] text-white">
              Haberler
            </h2>
            <span className="eyebrow">Analiz</span>
          </div>
          <p className="purpose mt-1">
            Kadro ve meta değişiklikleri — maçı izlemeden önceki bağlam.
          </p>
        </div>
        <span
          title="Tüm haberler yakında"
          className="flex shrink-0 items-center gap-1.5 text-[11px] text-white/40"
        >
          Tümü
          <SoonHint />
        </span>
      </header>

      <ul>
        {NEWS.map((item) => (
          <li key={item.title} className="border-t border-white/[0.08]">
            <div
              title={`${item.tag} · ${item.time}`}
              className="flex items-start gap-3 px-5 py-3.5"
            >
              <span
                className={`mt-0.5 shrink-0 rounded-full px-2 py-0.5 text-[9.5px] font-semibold uppercase tracking-[0.14em] ${
                  item.tone === "accent"
                    ? "bg-accent/10 text-accent"
                    : "bg-white/[0.05] text-white/45"
                }`}
              >
                {item.tag}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[13px] font-medium leading-snug text-white/85">
                  {item.title}
                </p>
                <span className="mt-1 block text-[10.5px] text-white/30">
                  {item.time}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
