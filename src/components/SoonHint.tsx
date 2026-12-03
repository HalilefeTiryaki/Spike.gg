/** Henüz bağlanmamış aksiyonların yanına konan "Yakında" etiketi. */
export function SoonHint() {
  return (
    <span
      title="Bu özellik yakında eklenecek"
      className="rounded-full border border-white/[0.12] px-1.5 py-[1px] text-[9px] font-semibold uppercase tracking-[0.14em] text-white/40"
    >
      Yakında
    </span>
  );
}
