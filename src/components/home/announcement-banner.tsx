"use client";

import { Megaphone, Sparkles, X } from "lucide-react";
import { useSyncExternalStore } from "react";
import type { SerializedAnnouncement } from "@/lib/community/queries";

const STORAGE_KEY = "studyroom:dismissed-announcements";
const CHANGE_EVENT = "studyroom-announcements-change";

function subscribe(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener(CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener(CHANGE_EVENT, callback);
  };
}

function getSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) ?? "";
  } catch {
    return "";
  }
}

function getServerSnapshot(): string {
  return "";
}

export function AnnouncementBanner({
  items,
}: {
  items: SerializedAnnouncement[];
}) {
  const rawDismissed = useSyncExternalStore(
    subscribe,
    getSnapshot,
    getServerSnapshot,
  );
  const dismissed = new Set(rawDismissed.split(",").filter(Boolean));
  const visible = items.filter((item) => !dismissed.has(item.id));

  if (visible.length === 0) return null;

  const dismiss = (id: string) => {
    try {
      const next = new Set(rawDismissed.split(",").filter(Boolean));
      next.add(id);
      window.localStorage.setItem(STORAGE_KEY, [...next].join(","));
      window.dispatchEvent(new Event(CHANGE_EVENT));
    } catch {
      // 本地存储不可用时保持展示即可
    }
  };

  return (
    <section
      aria-label="站内公告"
      className="mx-auto max-w-6xl px-4 pt-6 sm:px-6"
    >
      <div className="space-y-2.5">
        {visible.map((item) => {
          const isFeature = item.type === "FEATURE";
          return (
            <div
              key={item.id}
              role="status"
              className="flex items-start gap-3 rounded-2xl border border-gold/40 bg-gradient-to-r from-gold/15 via-card to-sage/10 px-4 py-3.5 shadow-sm"
            >
              <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gold/25 text-accent-deep">
                {isFeature ? (
                  <Sparkles className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Megaphone className="h-4 w-4" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                      isFeature
                        ? "bg-accent/15 text-accent-deep"
                        : "bg-sage/15 text-[#4f6f5e]"
                    }`}
                  >
                    {isFeature ? "新功能" : "公告"}
                  </span>
                  <p className="font-serif text-sm font-semibold text-ink">
                    {item.title}
                  </p>
                </div>
                <p className="mt-1 text-xs leading-relaxed text-ink-soft sm:text-sm">
                  {item.content}
                </p>
              </div>
              <button
                type="button"
                aria-label={`关闭公告：${item.title}`}
                title="关闭公告"
                onClick={() => dismiss(item.id)}
                className="mt-0.5 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-soft transition hover:bg-paper-deep hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}
