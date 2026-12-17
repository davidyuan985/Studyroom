"use client";

import type { TimelineEvent } from "@/lib/ai/schemas";

export function TimelineView({ events }: { events: TimelineEvent[] }) {
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-line bg-paper/40 px-4 py-10 text-center text-sm text-ink-soft">
        暂无时间线节点，请重新生成。
      </div>
    );
  }

  return (
    <div data-timeline-view="true">
      <ol className="relative mx-auto max-w-3xl space-y-4 md:space-y-2">
        <span
          className="absolute bottom-3 left-4 top-3 w-px bg-line md:left-1/2 md:-translate-x-1/2"
          aria-hidden="true"
        />
        {events.map((event, index) => {
          const isLeft = index % 2 === 0;
          return (
            <li
              key={`${event.time}-${index}`}
              className="relative pl-10 md:grid md:grid-cols-2 md:gap-8 md:pl-0"
              data-timeline-item="true"
            >
              <span
                className="absolute left-4 top-5 z-10 h-3 w-3 -translate-x-1/2 rounded-full border-2 border-card bg-accent shadow-sm md:left-1/2"
                aria-hidden="true"
              />
              <div
                className={`rounded-2xl border border-line bg-card p-4 shadow-sm sm:p-4 ${
                  isLeft ? "md:col-start-1 md:mb-4" : "md:col-start-2 md:mt-4"
                }`}
              >
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-[11px] font-medium text-accent-deep">
                    {event.time}
                  </span>
                  <span className="text-[11px] text-ink-soft">节点 {index + 1}</span>
                </div>
                <h3 className="mt-2 font-serif text-base font-semibold leading-snug text-ink">
                  {event.title}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
                  {event.description}
                </p>
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
