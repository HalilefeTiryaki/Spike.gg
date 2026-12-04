"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import type { SearchResponse, SearchSuggestion } from "@/lib/search";

/**
 * Arama kutusu + canlı öneriler.
 *
 * JavaScript olmadan da çalışır: gerçek bir `<form action="/ara" method="get">`
 * olduğu için öneri katmanı açılmasa bile gönderim `/ara?q=…` adresine gider.
 * Öneriler yazarken `/api/search` uç noktasından gelir (200 ms gecikmeli,
 * önceki istek iptal edilir). Ok tuşları ve Enter ile gezilebilir.
 */

const DEBOUNCE_MS = 200;

export function SearchBox({
  query,
  compact = false,
  autoFocus = false,
}: {
  query?: string;
  compact?: boolean;
  autoFocus?: boolean;
}) {
  const [value, setValue] = useState(query ?? "");
  const [groups, setGroups] = useState<SearchResponse["groups"]>([]);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(-1);
  const [loading, setLoading] = useState(false);

  const router = useRouter();
  const wrapper = useRef<HTMLDivElement>(null);
  const listId = useId();

  const items: SearchSuggestion[] = groups.flatMap((group) => group.items);

  /* Yazarken öneri getir: gecikmeli + iptal edilebilir. */
  useEffect(() => {
    const text = value.trim();
    if (text.length < 2) {
      setGroups([]);
      setLoading(false);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const timer = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(text)}`, {
        signal: controller.signal,
      })
        .then((response) => (response.ok ? response.json() : undefined))
        .then((payload: SearchResponse | undefined) => {
          if (controller.signal.aborted) return;
          setGroups(payload?.groups ?? []);
          setActive(-1);
        })
        .catch(() => {
          /* Öneri alınamazsa form gönderimi yine çalışır. */
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, DEBOUNCE_MS);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [value]);

  /* Dışına tıklanınca kapan. */
  useEffect(() => {
    function onPointerDown(event: MouseEvent) {
      if (!wrapper.current?.contains(event.target as Node)) setOpen(false);
    }

    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, []);

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "ArrowDown" && items.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActive((current) => (current + 1) % items.length);
      return;
    }

    if (event.key === "ArrowUp" && items.length > 0) {
      event.preventDefault();
      setOpen(true);
      setActive((current) => (current <= 0 ? items.length - 1 : current - 1));
      return;
    }

    if (event.key === "Enter" && open && active >= 0) {
      const item = items[active];
      if (item) {
        event.preventDefault();
        go(item.href);
      }
      return;
    }

    if (event.key === "Escape") {
      setOpen(false);
      setActive(-1);
    }
  }

  const panelOpen = open && value.trim().length >= 2;

  /* Her grubun ilk öğesinin düz liste içindeki sırası (ok tuşları için). */
  const offsets: number[] = [];
  let running = 0;
  for (const group of groups) {
    offsets.push(running);
    running += group.items.length;
  }

  return (
    <div ref={wrapper} className="relative">
      <form
        action="/ara"
        method="get"
        role="search"
        onSubmit={() => setOpen(false)}
        className={
          compact
            ? "hidden items-center gap-2 rounded-full border border-white/[0.12] bg-white/[0.04] px-3.5 py-1.5 text-[13px] text-white/70 transition focus-within:border-white/25 md:flex"
            : "flex w-full max-w-xl items-center gap-2.5 rounded-full border border-white/[0.12] bg-white/[0.04] px-4 py-2.5 text-[13.5px] text-white/80 transition focus-within:border-white/25"
        }
      >
        <svg
          viewBox="0 0 24 24"
          className="h-4 w-4 shrink-0 text-white/40"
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
          name="q"
          value={value}
          autoFocus={autoFocus}
          autoComplete="off"
          onChange={(event) => {
            setValue(event.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={onKeyDown}
          placeholder="Oyuncu, takım veya turnuva ara"
          aria-label="Oyuncu, takım, turnuva veya maç ara"
          role="combobox"
          aria-expanded={panelOpen}
          aria-controls={listId}
          aria-autocomplete="list"
          className="min-w-0 flex-1 bg-transparent text-white outline-none placeholder:text-white/30"
        />

        <button
          type="submit"
          title="Aramayı çalıştır"
          className="shrink-0 rounded-full border border-white/[0.14] px-2.5 py-[2px] text-[10.5px] font-semibold uppercase tracking-[0.12em] text-white/55 transition hover:border-white/25 hover:text-white"
        >
          {loading ? "…" : "Ara"}
        </button>
      </form>

      {panelOpen && (
        <div
          id={listId}
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(92vw,420px)] overflow-hidden rounded-panel border border-white/[0.12] bg-void-950/98 shadow-2xl backdrop-blur-xl"
        >
          {items.length === 0 ? (
            <p className="px-4 py-4 text-[11.5px] text-white/40">
              {loading ? "Aranıyor…" : "Eşleşen kayıt yok."}
            </p>
          ) : (
            <div className="max-h-[70vh] overflow-y-auto py-1">
              {groups.map((group, groupIndex) => {
                const offset = offsets[groupIndex] ?? 0;

                return (
                  <div key={group.kind} className="py-1">
                    <div className="px-4 py-1.5 text-[9.5px] font-semibold uppercase tracking-[0.18em] text-white/30">
                      {group.title}
                    </div>
                    {group.items.map((item, index) => {
                      const position = offset + index;
                      const isActive = position === active;

                      return (
                        <button
                          key={`${group.kind}-${item.id}`}
                          type="button"
                          onMouseEnter={() => setActive(position)}
                          onClick={() => go(item.href)}
                          className={`flex w-full items-center gap-2.5 px-4 py-2 text-left transition ${
                            isActive ? "bg-white/[0.07]" : "hover:bg-white/[0.04]"
                          }`}
                        >
                          {item.photoUrl || item.logoUrl ? (
                            <img
                              src={item.photoUrl ?? item.logoUrl}
                              alt=""
                              loading="lazy"
                              referrerPolicy="no-referrer"
                              className={`h-7 w-7 shrink-0 border border-white/[0.12] object-cover ${
                                item.photoUrl
                                  ? "rounded-full"
                                  : "rounded-md bg-white/[0.92] p-[3px] object-contain"
                              }`}
                            />
                          ) : (
                            <span className="grid h-7 w-7 shrink-0 place-items-center rounded-md border border-white/[0.12] text-[9px] font-semibold uppercase text-white/35">
                              {item.label.slice(0, 2)}
                            </span>
                          )}
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[12.5px] font-medium text-white/85">
                              {item.label}
                            </span>
                            {item.hint && (
                              <span className="block truncate text-[10.5px] text-white/35">
                                {item.hint}
                              </span>
                            )}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          )}

          <button
            type="button"
            onClick={() => go(`/ara?q=${encodeURIComponent(value.trim())}`)}
            className="flex w-full items-center justify-between gap-2 border-t border-white/[0.08] px-4 py-2.5 text-[11px] font-semibold uppercase tracking-[0.12em] text-white/45 transition hover:bg-white/[0.04] hover:text-white"
          >
            Tüm sonuçlar
            <span aria-hidden>→</span>
          </button>
        </div>
      )}
    </div>
  );
}
