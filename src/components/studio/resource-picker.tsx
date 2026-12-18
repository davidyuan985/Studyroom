"use client";

import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import type { StudioResourceOption } from "./types";

type ResourcePickerProps = {
  id?: string;
  options: StudioResourceOption[];
  value: string;
  onChange: (resourceId: string) => void;
  disabled?: boolean;
  emptyLabel?: string;
};

export function ResourcePicker({
  id,
  options,
  value,
  onChange,
  disabled = false,
  emptyLabel = "暂无可选资料",
}: ResourcePickerProps) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const listId = useId();

  const selectedIndex = options.findIndex((option) => option.id === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : null;

  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("pointerdown", handlePointerDown);
    return () => document.removeEventListener("pointerdown", handlePointerDown);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    listRef.current?.focus();
    listRef.current
      ?.querySelector<HTMLElement>(`[data-picker-index="${selectedIndex}"]`)
      ?.scrollIntoView({ block: "nearest" });
  }, [open, selectedIndex]);

  const openList = () => {
    setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    setOpen(true);
  };

  const closeList = () => {
    setOpen(false);
    triggerRef.current?.focus();
  };

  const commit = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.id);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleListKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closeList();
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (options.length === 0) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      const next = (activeIndex + step + options.length) % options.length;
      setActiveIndex(next);
      listRef.current
        ?.querySelector<HTMLElement>(`[data-picker-index="${next}"]`)
        ?.scrollIntoView({ block: "nearest" });
      return;
    }
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      commit(activeIndex);
    }
  };

  return (
    <div ref={wrapperRef} className="relative min-w-0 flex-1 sm:max-w-[340px]">
      <button
        ref={triggerRef}
        id={id}
        type="button"
        disabled={disabled}
        onClick={() => (open ? closeList() : openList())}
        onKeyDown={(event) => {
          if (event.key === "ArrowDown" && !open) {
            event.preventDefault();
            openList();
          }
        }}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        data-studio-resource-select="true"
        className={`flex w-full min-w-0 items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-sm transition ${
          open
            ? "border-accent bg-card shadow-sm"
            : "border-line bg-paper/50 hover:border-accent/40"
        } text-ink focus:border-accent focus:outline-none disabled:cursor-not-allowed disabled:opacity-60`}
      >
        <span className="flex min-w-0 items-center gap-2">
          <span className={`truncate ${selected ? "text-ink" : "text-ink-soft/70"}`}>
            {selected ? selected.title : emptyLabel}
          </span>
          {selected && !selected.hasText ? (
            <span className="shrink-0 rounded-full bg-gold/25 px-1.5 py-0.5 text-[10px] font-medium text-[#7a5c22]">
              无正文
            </span>
          ) : null}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={`h-4 w-4 shrink-0 text-ink-soft transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open ? (
        <div
          ref={listRef}
          id={listId}
          role="listbox"
          tabIndex={-1}
          aria-label="选择学习资料"
          onKeyDown={handleListKeyDown}
          className="absolute left-0 right-0 z-30 mt-2 max-h-[min(56vh,340px)] overflow-y-auto rounded-xl border border-line bg-card p-1.5 shadow-lg shadow-ink/10 focus:outline-none"
        >
          {options.length === 0 ? (
            <p className="px-3 py-6 text-center text-xs text-ink-soft">{emptyLabel}</p>
          ) : (
            options.map((option, index) => {
              const isSelected = option.id === value;
              const isActive = index === activeIndex;
              return (
                <button
                  key={option.id}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  data-picker-index={index}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => commit(index)}
                  className={`flex w-full items-start gap-2 rounded-lg px-2.5 py-2 text-left text-sm transition ${
                    isSelected
                      ? "bg-accent/10 text-accent-deep"
                      : isActive
                        ? "bg-paper text-ink"
                        : "text-ink hover:bg-paper"
                  }`}
                >
                  <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center">
                    {isSelected ? (
                      <Check className="h-4 w-4 text-accent-deep" aria-hidden="true" />
                    ) : null}
                  </span>
                  <span className="line-clamp-2 min-w-0 flex-1 break-words leading-relaxed">
                    {option.title}
                  </span>
                  {!option.hasText ? (
                    <span className="mt-0.5 shrink-0 rounded-full bg-gold/25 px-1.5 py-0.5 text-[10px] font-medium text-[#7a5c22]">
                      暂无正文
                    </span>
                  ) : null}
                </button>
              );
            })
          )}
        </div>
      ) : null}
    </div>
  );
}
