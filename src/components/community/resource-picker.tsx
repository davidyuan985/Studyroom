"use client";

import { Check, FileText, Search } from "lucide-react";
import { useState } from "react";
import {
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMAT_LABELS,
  type MaterialTypeValue,
  type ResourceFormatValue,
} from "@/lib/library/labels";

export type ResourceOption = {
  id: string;
  title: string;
  format: string;
  materialType: string;
  category: string;
};

export const MAX_RECOMMENDED_RESOURCES = 3;

export function ResourcePicker({
  resources,
  selectedIds,
  onChange,
}: {
  resources: ResourceOption[];
  selectedIds: string[];
  onChange: (next: string[]) => void;
}) {
  const [keyword, setKeyword] = useState("");
  const filtered = keyword.trim()
    ? resources.filter((item) =>
        item.title.toLowerCase().includes(keyword.trim().toLowerCase()),
      )
    : resources;
  const selected = new Set(selectedIds);

  const toggle = (id: string) => {
    if (selected.has(id)) {
      onChange(selectedIds.filter((item) => item !== id));
      return;
    }
    if (selectedIds.length >= MAX_RECOMMENDED_RESOURCES) return;
    onChange([...selectedIds, id]);
  };

  return (
    <div className="rounded-xl border border-line bg-paper/40 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-ink-soft">
          推荐资料（可选，最多 {MAX_RECOMMENDED_RESOURCES} 份）
        </span>
        <span className="text-[11px] text-ink-soft/80">
          已选 {selectedIds.length}/{MAX_RECOMMENDED_RESOURCES}
        </span>
      </div>

      {resources.length === 0 ? (
        <p className="mt-2 text-xs text-ink-soft">
          资料库里暂时没有可推荐的资料。
        </p>
      ) : (
        <>
          {resources.length > 4 ? (
            <div className="relative mt-2.5">
              <Search
                className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-soft"
                aria-hidden="true"
              />
              <input
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
                placeholder="按标题筛选资料"
                aria-label="按标题筛选推荐资料"
                className="w-full rounded-lg border border-line bg-card py-1.5 pl-8 pr-2.5 text-xs text-ink outline-none transition placeholder:text-ink-soft/60 focus:border-accent"
              />
            </div>
          ) : null}

          {filtered.length === 0 ? (
            <p className="mt-2 text-xs text-ink-soft">没有匹配的资料标题。</p>
          ) : (
            <div className="mt-2.5 max-h-40 space-y-1.5 overflow-y-auto pr-1">
              {filtered.map((item) => {
                const isSelected = selected.has(item.id);
                const disabled =
                  !isSelected && selectedIds.length >= MAX_RECOMMENDED_RESOURCES;
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={isSelected}
                    disabled={disabled}
                    onClick={() => toggle(item.id)}
                    className={`flex w-full items-center gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition ${
                      isSelected
                        ? "border-accent/60 bg-accent/10 text-ink"
                        : "border-line bg-card text-ink-soft hover:border-accent/40 hover:text-ink"
                    } disabled:cursor-not-allowed disabled:opacity-45`}
                  >
                    <span
                      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded border ${
                        isSelected
                          ? "border-accent bg-accent text-white"
                          : "border-line bg-paper"
                      }`}
                    >
                      {isSelected ? (
                        <Check className="h-3 w-3" aria-hidden="true" />
                      ) : null}
                    </span>
                    <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span className="min-w-0 flex-1 truncate">{item.title}</span>
                    <span className="shrink-0 rounded bg-paper-deep px-1.5 py-0.5 text-[10px] text-ink-soft">
                      {RESOURCE_FORMAT_LABELS[item.format as ResourceFormatValue] ??
                        item.format}
                    </span>
                    <span className="hidden shrink-0 rounded bg-accent/10 px-1.5 py-0.5 text-[10px] text-accent-deep sm:inline">
                      {MATERIAL_TYPE_LABELS[item.materialType as MaterialTypeValue] ??
                        item.materialType}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
