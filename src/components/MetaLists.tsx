import { agentIcon } from "@/lib/assets";
import type { AgentMetaView } from "@/lib/view";
import { AgentBadge } from "./Badges";

function pct(value: number): string {
  return `${Math.round(value * 100)}%`;
}

/**
 * Ajan meta: kaynağın oyuncu istatistik satırlarındaki ajan seçim paylarının
 * ortalaması. Kazanma oranı kaynakta yoksa gösterilmez — uydurulmaz.
 */
export function AgentMetaList({ agents }: { agents: AgentMetaView[] }) {
  return (
    <>
      <div className="flex items-center gap-2 px-3 pb-1 pt-1">
        <span className="flex-1" />
        <span
          title="Bu ajanın istatistik satırlarındaki ortalama seçim payı"
          className="w-11 cursor-help text-right text-[9px] font-semibold uppercase tracking-[0.12em] text-white/30"
        >
          Seçim
        </span>
      </div>

      <ul className="space-y-0.5">
        {agents.map((agent) => (
          <li
            key={agent.name}
            title={`${agent.name}${agent.role ? ` — ${agent.role}` : ""}: ${pct(agent.pickRate)} ortalama seçim payı`}
            className="rounded-lg px-3 py-2 transition hover:bg-white/[0.04]"
          >
            <div className="flex items-center gap-2">
              <AgentBadge
                name={agent.name}
                role={agent.role}
                src={agent.iconUrl ?? agentIcon(agent.name)}
              />
              <span className="min-w-0 flex-1 truncate text-[12.5px] font-medium text-white/85">
                {agent.name}
              </span>
              {agent.role && (
                <span className="shrink-0 text-[10px] uppercase tracking-[0.12em] text-white/30">
                  {agent.role}
                </span>
              )}
              <span className="num w-11 shrink-0 text-right text-[11.5px] text-white/80">
                {pct(agent.pickRate)}
              </span>
            </div>
            <div className="mt-1.5 flex items-center gap-2">
              <div className="stat-bar h-[3px] flex-1">
                <div
                  className="h-full rounded-full bg-white/20"
                  style={{ width: `${Math.min(100, agent.pickRate * 100)}%` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>

      <p className="purpose mt-1.5 border-t border-white/[0.08] px-3 pt-2.5">
        Seçim payı, istatistik satırlarındaki ajan yüzdelerinin ortalamasıdır;
        kompozisyon seçimini buradan okuyabilirsin.
      </p>
    </>
  );
}
