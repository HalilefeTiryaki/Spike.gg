import type { TeamView } from "@/lib/view";

/**
 * Rozetler kendi görselini basar — logo/ikon çizilmez:
 * - takım: kaynağın verdiği logo (`team.logoUrl`, örn. Liquipedia), yoksa
 *   `public/teams/<etiket>.png`, o da yoksa nötr yer tutucu
 * - oyuncu: `public/players/<IGN>.png`
 * - ajan: `public/agents/<ajan>.png` (Valorant ajan portreleri)
 * Renkli/gradyanlı logo üretilmez.
 */

const LOGO_SIZES = {
  sm: { box: "h-7 w-7 rounded-md", pad: "p-[3px]" },
  lg: { box: "h-12 w-12 rounded-lg sm:h-14 sm:w-14", pad: "p-1.5" },
} as const;

export function TeamBadge({
  team,
  src,
  size = "sm",
}: {
  team: TeamView;
  src?: string;
  size?: keyof typeof LOGO_SIZES;
}) {
  const { box, pad } = LOGO_SIZES[size];
  const image = team.logoUrl ?? src;

  return (
    <span
      title={team.name}
      /* Kulüp logoları açık zemin için çizilmiş (siyah/lacivert); koyu temada
         okunabilsin diye beyazımsı nötr bir rozet zemini kullanılır. */
      className={`grid shrink-0 place-items-center overflow-hidden border border-white/[0.12] bg-white/[0.92] ${pad} ${box}`}
    >
      {image ? (
        <img
          src={image}
          alt=""
          loading="lazy"
          decoding="async"
          /* Liquipedia görselleri dış sitelerden gelen istekleri (Referer)
             403 ile reddediyor; bu yüzden referer gönderilmez. */
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain"
        />
      ) : (
        <span className="text-[9px] font-semibold uppercase tracking-wide text-white/35">
          {team.tag}
        </span>
      )}
    </span>
  );
}

export function PlayerAvatar({ ign, src }: { ign: string; src?: string }) {
  return (
    <span
      title={`${ign} profil fotoğrafı`}
      className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-full border border-white/[0.1] bg-white/[0.05]"
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="text-[10.5px] font-semibold uppercase tracking-wide text-white/40">
          {ign.slice(0, 2)}
        </span>
      )}
    </span>
  );
}

const AGENT_SIZES = {
  sm: "h-8 w-8 rounded-md text-[10px]",
  xs: "h-5 w-5 rounded text-[8.5px]",
} as const;

export function AgentBadge({
  name,
  src,
  role,
  size = "sm",
}: {
  name: string;
  src?: string;
  role?: string;
  size?: keyof typeof AGENT_SIZES;
}) {
  return (
    <span
      title={role ? `${name} — ${role}` : name}
      className={`grid shrink-0 place-items-center overflow-hidden border border-white/[0.08] bg-white/[0.05] ${AGENT_SIZES[size]}`}
    >
      {src ? (
        <img
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
        />
      ) : (
        <span className="font-semibold uppercase text-white/40">
          {name.slice(0, 1)}
        </span>
      )}
    </span>
  );
}
