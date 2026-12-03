import { agentIcon } from "@/lib/assets";
import type { AgentMeta, MapMeta } from "@/lib/mock-data";
import { AgentBadge } from "./Badges";

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/** Sütun başlıkları: kısaltmanın ne ölçtüğünü `title` ile söyler. */
function ColumnHeads({
  labels,
}: {
  labels: { label: string; purpose: string }[];
}) {
  return (
    <div className="flex items-center gap-2 px-3 pb-1 pt-1">
      <span className="flex-1" />
      {labels.map(({ label, purpose }) => (
        <span
          key={label}
          title={purpose}
          className="w-11 cursor-help text-right text-[9px] font-semibold uppercase tracking-[0.12em] text-white/30"
        >
          {label}
        </span>
      ))}
    </div>
  );
}

export function AgentMetaList({ agents }: { agents: AgentMeta[] }) {
  return (
    <>
      <ColumnHeads
        labels={[
          { label: "Seçim", purpose: "Bu ajanın maçlarda seçilme oranı" },
          {
            label: "Kazanma",
            purpose: "Bu ajan seçildiğinde takımın kazanma oranı",
          },
        ]}
      />
      <ul className="space-y-0.5">
        {agents.map((agent) => (
          <li
            key={agent.name}
            title={`${agent.name} — ${agent.role}: ${pct(agent.pickRate)} seçim, ${pct(agent.winRate)} kazanma`}
            className="rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
          >
            <div className="flex items-center gap-2">
              <AgentBadge
                name={agent.name}
                role={agent.role}
                src={agentIcon(agent.name)}
              />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-white/85">
                {agent.name}
              </span>
              <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-white/30">
                {agent.role}
              </span>
              <span className="num w-11 shrink-0 text-right text-[11.5px] text-white/80">
                {pct(agent.pickRate)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="stat-bar h-[3px] flex-1">
                <div
                  className="h-full rounded-full bg-white/20"
                  style={{ width: `${agent.pickRate * 100}%` }}
                />
              </div>
              <span
                className={`num w-11 shrink-0 text-right text-[10.5px] ${
                  agent.winRate >= 0.5 ? "text-win" : "text-loss/80"
                }`}
              >
                {pct(agent.winRate)}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

export function MapMetaList({ maps }: { maps: MapMeta[] }) {
  return (
    <>
      <ColumnHeads
        labels={[
          { label: "Pick", purpose: "Haritanın maçlarda seçilme oranı" },
          { label: "Win", purpose: "Bu haritada genel kazanma oranı" },
          {
            label: "Atk",
            purpose: "Saldırı tarafında oynayan takımın kazanma oranı",
          },
        ]}
      />
      <ul className="space-y-0.5">
        {maps.map((map) => (
          <li
            key={map.name}
            title={`${map.name}: ${pct(map.pickRate)} pick, ${pct(map.winRate)} kazanma, saldırıda ${pct(map.attackWinRate)}`}
            className="flex items-center gap-2 rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
          >
            <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-white/85">
              {map.name}
            </span>
            <span className="num w-11 text-right text-[11.5px] text-white/60">
              {pct(map.pickRate)}
            </span>
            <span
              className={`num w-11 text-right text-[11.5px] ${
                map.winRate >= 0.5 ? "text-win" : "text-loss/80"
              }`}
            >
              {pct(map.winRate)}
            </span>
            <span className="num w-11 text-right text-[11.5px] text-white/45">
              {pct(map.attackWinRate)}
            </span>
          </li>
        ))}
      </ul>
    </>
  );
}
