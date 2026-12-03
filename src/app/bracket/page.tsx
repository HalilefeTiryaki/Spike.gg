import type { Metadata } from "next";
import Link from "next/link";
import { BracketRound } from "@/components/Bracket";
import { Header } from "@/components/Header";
import {
  FEATURED_TOURNAMENT as T,
  GRAND_FINAL,
  LIVE_MATCHES,
  LOWER_BRACKET,
  UPPER_BRACKET,
} from "@/lib/mock-data";

export const metadata: Metadata = {
  title: "Playoff bracket'i — SPIKE.gg",
  description:
    "VCT 2026 Masters Toronto playoff bracket'i: üst/alt bracket maçları, skorlar ve büyük final.",
};

/** Her turun ne işe yaradığını söyleyen tek satır — bracket okunur kalır. */
const ROUND_PURPOSE: Record<string, string> = {
  "Üst çeyrek final": "Kazanan üst yarı finale çıkar, kaybeden alt bracket'e düşer.",
  "Üst yarı final": "Kazanan üst finali oynar, kaybeden alt bracket'e düşer.",
  "Üst final": "Kazanan büyük finale üst taraftan gider.",
  "Alt tur 1": "Üst bracket'te kaybedenler buradan devam eder.",
  "Alt tur 2": "Alt bracket'in eleme turu; kaybeden turnuvadan çıkar.",
  "Alt final": "Kazanan büyük finale alt taraftan gider.",
};

function Legend() {
  return (
    <div className="flex flex-wrap items-center gap-3 text-[10.5px] uppercase tracking-[0.12em] text-white/40">
      <span title="Maç şu an oynanıyor" className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-accent" />
        Canlı
      </span>
      <span title="Maç oynandı ve sonuçlandı" className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full bg-white/40" />
        Tamamlandı
      </span>
      <span title="Maç henüz oynanmadı" className="flex items-center gap-1.5">
        <span className="h-1.5 w-1.5 rounded-full border border-white/30" />
        Yaklaşan
      </span>
    </div>
  );
}

export default function BracketPage() {
  return (
    <div className="min-h-screen">
      <Header liveCount={LIVE_MATCHES.length} />

      <main className="shell py-6 lg:py-8">
        <Link
          href="/"
          title="Canlı skorların olduğu ana sayfaya dön"
          className="text-[12px] text-white/40 transition hover:text-white"
        >
          ← Ana sayfa
        </Link>

        <header className="mt-4 flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="eyebrow">{T.eyebrow}</span>
            <h1 className="mt-2 text-[28px] font-extrabold leading-none tracking-[-0.03em] text-white sm:text-[36px]">
              Playoff bracket'i
            </h1>
            <p className="mt-2 text-[12px] text-white/45">
              {T.name} <span className="text-white/20">·</span> {T.location}{" "}
              <span className="text-white/20">·</span> {T.dates}{" "}
              <span className="text-white/20">·</span> 8 takım, çift eleme
            </p>
            <p className="purpose mt-1.5">
              Eleme yolunu tek bakışta gösterir: kim kimi eledi, kim hangi
              taraftan büyük finale geldi.
            </p>
          </div>

          <Legend />
        </header>

        <section className="card card-live mt-6 p-4 sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <span className="eyebrow">
                Büyük final · {GRAND_FINAL.format}
              </span>
              <h2 className="mt-2 text-[19px] font-extrabold tracking-[-0.02em] text-white">
                {GRAND_FINAL.timeLabel} 2026 · {T.location}
              </h2>
              <p className="mt-1 text-[11.5px] text-white/45">
                {GRAND_FINAL.placeholderA}{" "}
                <span className="text-white/25">vs</span>{" "}
                {GRAND_FINAL.placeholderB}
              </p>
              <p className="purpose mt-1.5">
                Üst ve alt bracket galibi burada karşılaşır; kazanan şampiyon
                olur.
              </p>
            </div>
            <div className="shrink-0 rounded-panel border border-dashed border-white/[0.12] px-4 py-2.5 text-[11px] text-white/40">
              Şampiyon{" "}
              <span className="font-semibold text-white/60">bekleniyor</span>
            </div>
          </div>
        </section>

        <section className="card mt-5 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-white">
                Üst bracket
              </h2>
              <p className="purpose mt-1">
                Kazanma yolu: kaybeden elenmez, alt bracket'e düşer.
              </p>
            </div>
            <span className="eyebrow">{T.stage}</span>
          </div>
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <div className="flex min-w-[660px] items-stretch gap-3 md:min-h-[360px]">
              {UPPER_BRACKET.map((round) => (
                <BracketRound
                  key={round.title}
                  title={round.title}
                  purpose={ROUND_PURPOSE[round.title] ?? "Tur eşleşmeleri"}
                  matches={round.matches}
                />
              ))}
            </div>
          </div>
        </section>

        <section className="card mt-5 p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-[12.5px] font-bold uppercase tracking-[0.16em] text-white">
                Alt bracket
              </h2>
              <p className="purpose mt-1">
                İkinci şans: burada kaybeden turnuvadan çıkar.
              </p>
            </div>
            <span className="eyebrow">Elensen elenir</span>
          </div>
          <div className="-mx-1 overflow-x-auto px-1 pb-1">
            <div className="flex min-w-[660px] items-stretch gap-3 md:min-h-[280px]">
              {LOWER_BRACKET.map((round) => (
                <BracketRound
                  key={round.title}
                  title={round.title}
                  purpose={ROUND_PURPOSE[round.title] ?? "Tur eşleşmeleri"}
                  matches={round.matches}
                />
              ))}
            </div>
          </div>
        </section>

        <p className="mt-4 text-[11px] leading-relaxed text-white/30">
          Bracket örnek veriyle çizilir; alt bracket yerleşimi turnuvanın örnek
          formatını yansıtır, gerçek eşleşmeler turnuva kurallarına göre
          güncellenir.
        </p>
      </main>

      <footer className="mt-10 border-t border-white/[0.08] py-7">
        <p className="shell text-[11px] text-white/30">
          SPIKE.gg — MVP. Veriler örnek; canlı API entegrasyonu sonraki adımda.
        </p>
      </footer>
    </div>
  );
}
