"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown, Check, Search, Layers, X, ChevronRight } from "lucide-react";
import TrackBadgeIcon from "@/components/TrackBadgeIcon";

export interface TrackOption {
  id: string;
  name: string;
}

interface TrackSelectorProps {
  tracks: TrackOption[];
  selectedTrackId: string;
  onTrackChange: (trackId: string) => void;
  allowAll?: boolean;
  allLabel?: string;
  disabled?: boolean;
  onBeforeChange?: (nextTrackId: string) => boolean;
  align?: "left" | "right";
  compactMobileTrigger?: boolean;
}

/**
 * Accessible searchable single-select Track Filter matching Screens 05 & 16.
 * Desktop: 360px anchored popover with keyboard navigation (Arrow/Home/End/Enter/Escape).
 * Mobile: Full-width trigger chip + bottom sheet drawer.
 */
export default function TrackSelector({
  tracks,
  selectedTrackId,
  onTrackChange,
  allowAll = true,
  allLabel = "All tracks",
  disabled = false,
  onBeforeChange,
  align = "right",
  compactMobileTrigger = false,
}: TrackSelectorProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const selectedLabel = useMemo(() => {
    if (!selectedTrackId || selectedTrackId === "ALL") return allowAll ? "All Tracks" : tracks[0]?.name || "Track";
    return tracks.find((t) => t.id === selectedTrackId)?.name || "All Tracks";
  }, [selectedTrackId, tracks, allowAll]);

  const options = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list: Array<{ id: string; name: string; isAll?: boolean }> = [];
    if (allowAll && (!q || allLabel.toLowerCase().includes(q) || "all".includes(q))) {
      list.push({ id: "ALL", name: allLabel, isAll: true });
    }
    for (const t of tracks) {
      if (!q || t.name.toLowerCase().includes(q)) {
        list.push({ id: t.id, name: t.name });
      }
    }
    return list;
  }, [tracks, allowAll, allLabel, query]);

  useEffect(() => {
    if (open) {
      const idx = options.findIndex((o) => o.id === (selectedTrackId || "ALL"));
      setActiveIndex(idx >= 0 ? idx : 0);
      setTimeout(() => searchInputRef.current?.focus(), 20);
    } else {
      setQuery("");
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex((prev) => (prev >= options.length ? Math.max(0, options.length - 1) : prev));
  }, [options.length]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleEsc);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleEsc);
    };
  }, [open]);

  const commitSelection = (nextId: string) => {
    if (nextId !== selectedTrackId) {
      if (onBeforeChange && !onBeforeChange(nextId)) {
        setOpen(false);
        return;
      }
      try {
        sessionStorage.setItem("eelu_staff_track_filter", nextId);
      } catch {}
      onTrackChange(nextId);
    }
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!open) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (options.length === 0 ? 0 : (prev + 1) % options.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (options.length === 0 ? 0 : (prev - 1 + options.length) % options.length));
    } else if (e.key === "Home") {
      e.preventDefault();
      setActiveIndex(0);
    } else if (e.key === "End") {
      e.preventDefault();
      setActiveIndex(Math.max(0, options.length - 1));
    } else if (e.key === "Enter" && options[activeIndex]) {
      e.preventDefault();
      commitSelection(options[activeIndex].id);
    }
  };

  // Single authorized track renders as a clean non-interactive context chip
  if (disabled || (!allowAll && tracks.length <= 1)) {
    return (
      <div
        className="inline-flex items-center gap-2 min-h-[40px] px-3.5 rounded-[10px] border text-[13.5px] font-medium"
        style={{
          backgroundColor: "var(--sp-panel)",
          borderColor: "var(--sp-line)",
          color: "var(--sp-ink)",
        }}
      >
        <TrackBadgeIcon name={selectedLabel} size="sm" />
        <span className="truncate max-w-[180px]">{selectedLabel}</span>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="relative" onKeyDown={handleKeyDown}>
      {/* Trigger Button */}
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-controls="track-filter-listbox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={`Track filter: ${selectedLabel}`}
        onClick={() => setOpen((v) => !v)}
        className={`inline-flex items-center justify-between gap-2.5 min-h-[40px] rounded-[10px] border px-3.5 text-[13.5px] font-medium transition-colors cursor-pointer ${
          compactMobileTrigger ? "w-full min-h-[44px] px-4 text-[14.5px]" : "max-w-[220px]"
        } ${open ? "border-[#FFBE38]" : "hover:border-[#FFBE38]/70"}`}
        style={{
          backgroundColor: "var(--sp-panel)",
          borderColor: open ? "#FFBE38" : "var(--sp-line)",
          color: "var(--sp-ink)",
        }}
      >
        <span className="inline-flex items-center gap-2 min-w-0">
          {compactMobileTrigger && selectedTrackId && selectedTrackId !== "ALL" && (
            <TrackBadgeIcon name={selectedLabel} size="sm" />
          )}
          {compactMobileTrigger && (!selectedTrackId || selectedTrackId === "ALL") && (
            <Layers className="w-4 h-4 text-[var(--sp-muted)] shrink-0" />
          )}
          <span className="truncate">{selectedLabel}</span>
        </span>
        <ChevronDown
          className={`w-4 h-4 text-[var(--sp-muted)] shrink-0 transition-transform ${
            open ? "rotate-180 text-[#FFBE38]" : ""
          }`}
        />
      </button>

      {/* Desktop Anchored Popover (Screen 05) */}
      {open && !compactMobileTrigger && (
        <div
          className={`hidden md:block absolute top-full mt-2.5 z-50 w-[356px] max-w-[calc(100vw-32px)] rounded-[15px] border p-4 shadow-2xl ${
            align === "right" ? "right-0" : "left-0"
          }`}
          style={{
            backgroundColor: "var(--sp-panel)",
            borderColor: "var(--sp-line)",
            color: "var(--sp-ink)",
          }}
        >
          <div className="text-[11px] font-bold uppercase tracking-[1.6px] text-[#946000] dark:text-[#FFBE38] mb-2.5">
            Track filter
          </div>

          <div className="relative mb-3">
            <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Find a track"
              aria-label="Find a track"
              className="w-full min-h-[42px] rounded-[10px] border pl-9 pr-12 text-[13.5px] focus:outline-none focus:border-[#FFBE38]"
              style={{
                backgroundColor: "var(--sp-bg)",
                borderColor: "#FFBE38",
                color: "var(--sp-ink)",
              }}
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            ) : (
              <span
                className="absolute right-2.5 top-1/2 -translate-y-1/2 px-1.5 py-0.5 rounded border text-[10.5px] font-medium text-[var(--sp-muted)] select-none"
                style={{ borderColor: "var(--sp-line)" }}
              >
                Esc
              </span>
            )}
          </div>

          <div
            id="track-filter-listbox"
            role="listbox"
            aria-label="Available tracks"
            className="max-h-[320px] overflow-y-auto space-y-1"
          >
            {options.length === 0 ? (
              <p className="py-6 text-center text-[13.5px] text-[var(--sp-muted)]">
                No tracks match &ldquo;{query}&rdquo;.
              </p>
            ) : (
              options.map((opt, idx) => {
                const isSelected = (selectedTrackId || "ALL") === opt.id;
                const isHighlighted = idx === activeIndex;
                return (
                  <div key={opt.id}>
                    {idx === 1 && options[0]?.isAll && (
                      <div
                        className="mt-2 pt-2.5 mb-1.5 border-t text-[11.5px] font-medium text-[var(--sp-muted)] px-1"
                        style={{ borderColor: "var(--sp-line)" }}
                      >
                        Available tracks
                      </div>
                    )}
                    <button
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => commitSelection(opt.id)}
                      className={`w-full min-h-[44px] px-3 py-2 rounded-[10px] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer border ${
                        isSelected
                          ? "border-[#FFBE38]/55 bg-[#172F49] dark:bg-[#172F49] light:bg-amber-50"
                          : isHighlighted
                          ? "border-transparent bg-white/[0.04]"
                          : "border-transparent hover:bg-white/[0.03]"
                      }`}
                      style={
                        isSelected
                          ? {
                              boxShadow: "inset 3px 0 0 #FFBE38",
                              backgroundColor: "var(--sp-chip)",
                            }
                          : undefined
                      }
                    >
                      <span className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-[8px] border flex items-center justify-center shrink-0"
                          style={{
                            backgroundColor: "var(--sp-bg)",
                            borderColor: "var(--sp-line)",
                          }}
                        >
                          {opt.isAll ? (
                            <Layers className="w-4 h-4 text-[var(--sp-muted)]" />
                          ) : (
                            <TrackBadgeIcon name={opt.name} size="sm" />
                          )}
                        </span>
                        <span
                          dir="auto"
                          className={`text-[14px] truncate ${
                            isSelected
                              ? "font-semibold text-[#946000] dark:text-[#FFBE38]"
                              : "font-medium text-[var(--sp-ink)]"
                          }`}
                        >
                          {opt.name}
                        </span>
                      </span>

                      {isSelected ? (
                        <Check className="w-4 h-4 text-[#946000] dark:text-[#FFBE38] shrink-0" />
                      ) : opt.isAll ? (
                        <ChevronRight className="w-4 h-4 text-[var(--sp-muted)] shrink-0" />
                      ) : null}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <div
            className="mt-3 pt-2.5 border-t flex items-center gap-4 text-[11.5px] text-[var(--sp-muted)]"
            style={{ borderColor: "var(--sp-line)" }}
          >
            <span>↑↓ Navigate</span>
            <span>↵ Select</span>
          </div>
        </div>
      )}

      {/* Mobile Bottom Sheet (Screen 16) */}
      {open && compactMobileTrigger && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Track filter"
          className="fixed inset-0 z-[70] bg-black/65 backdrop-blur-[2px] flex items-end"
          onClick={() => setOpen(false)}
        >
          <div
            className="w-full rounded-t-[20px] border-t p-5 pb-[calc(24px+env(safe-area-inset-bottom))] max-h-[82vh] flex flex-col shadow-2xl"
            style={{
              backgroundColor: "var(--sp-panel)",
              borderColor: "var(--sp-line)",
              color: "var(--sp-ink)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-[18px] font-bold">Track filter</h3>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close track filter"
                className="w-9 h-9 rounded-lg flex items-center justify-center text-[var(--sp-muted)] hover:text-[var(--sp-ink)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="relative mb-3">
              <Search className="w-4 h-4 text-[var(--sp-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Find a track"
                aria-label="Find a track"
                className="w-full min-h-[44px] rounded-[11px] border pl-10 pr-9 text-[14.5px] focus:outline-none focus:border-[#FFBE38]"
                style={{
                  backgroundColor: "var(--sp-bg)",
                  borderColor: "#FFBE38",
                  color: "var(--sp-ink)",
                }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-[var(--sp-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            <div className="overflow-y-auto space-y-1.5 flex-1">
              {options.length === 0 ? (
                <p className="py-8 text-center text-[14px] text-[var(--sp-muted)]">
                  No tracks match &ldquo;{query}&rdquo;.
                </p>
              ) : (
                options.map((opt, idx) => {
                  const isSelected = (selectedTrackId || "ALL") === opt.id;
                  return (
                    <div key={opt.id}>
                      {idx === 1 && options[0]?.isAll && (
                        <div
                          className="my-2 border-t"
                          style={{ borderColor: "var(--sp-line)" }}
                        />
                      )}
                      <button
                        type="button"
                        onClick={() => commitSelection(opt.id)}
                        className="w-full min-h-[48px] px-3.5 py-2.5 rounded-[11px] flex items-center justify-between gap-3 text-left transition-colors cursor-pointer border"
                        style={
                          isSelected
                            ? {
                                backgroundColor: "var(--sp-chip)",
                                borderColor: "rgba(255, 190, 56, 0.45)",
                                boxShadow: "inset 3px 0 0 #FFBE38",
                              }
                            : {
                                borderColor: "transparent",
                              }
                        }
                      >
                        <span className="flex items-center gap-3 min-w-0">
                          <span
                            className="w-9 h-9 rounded-[9px] border flex items-center justify-center shrink-0"
                            style={{
                              backgroundColor: "var(--sp-bg)",
                              borderColor: "var(--sp-line)",
                            }}
                          >
                            {opt.isAll ? (
                              <Layers className="w-4 h-4 text-[var(--sp-muted)]" />
                            ) : (
                              <TrackBadgeIcon name={opt.name} size="sm" />
                            )}
                          </span>
                          <span
                            dir="auto"
                            className={`text-[15px] truncate ${
                              isSelected
                                ? "font-semibold text-[#946000] dark:text-[#FFBE38]"
                                : "font-medium text-[var(--sp-ink)]"
                            }`}
                          >
                            {opt.name}
                          </span>
                        </span>
                        {isSelected && (
                          <Check className="w-4 h-4 text-[#946000] dark:text-[#FFBE38] shrink-0" />
                        )}
                      </button>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
