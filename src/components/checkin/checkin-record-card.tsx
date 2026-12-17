/* eslint-disable @next/next/no-img-element */

import { Clock, Eye, Lock } from "lucide-react";
import type { SerializedCheckin } from "@/lib/checkin/queries";
import {
  formatCheckinDateLabel,
  formatStudyMinutes,
} from "@/lib/checkin/date";

export function CheckinRecordCard({
  checkin,
  showAuthor = true,
  compact = false,
}: {
  checkin: SerializedCheckin;
  showAuthor?: boolean;
  compact?: boolean;
}) {
  const isPrivate = checkin.visibility === "PRIVATE";
  return (
    <article
      className={`rounded-2xl border border-line bg-card shadow-sm ${
        compact ? "p-4" : "p-4 sm:p-5"
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          {showAuthor ? (
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-paper-deep text-xs font-semibold text-accent">
              {checkin.author.displayName.slice(0, 1)}
            </span>
          ) : null}
          <div className="min-w-0">
            {showAuthor ? (
              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="text-sm font-medium text-ink">
                  {checkin.author.displayName}
                </span>
                <span className="text-xs text-ink-soft">
                  @{checkin.author.username}
                </span>
              </div>
            ) : null}
            <p className="text-xs text-ink-soft">
              {formatCheckinDateLabel(checkin.date)}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {checkin.minutes > 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-paper-deep px-2.5 py-0.5 text-[11px] text-ink-soft">
              <Clock className="h-3 w-3" aria-hidden="true" />
              {formatStudyMinutes(checkin.minutes)}
            </span>
          ) : null}
          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-medium ${
              isPrivate
                ? "bg-gold/25 text-[#7a5c22]"
                : "bg-sage/15 text-[#4f6f5e]"
            }`}
          >
            {isPrivate ? (
              <Lock className="h-3 w-3" aria-hidden="true" />
            ) : (
              <Eye className="h-3 w-3" aria-hidden="true" />
            )}
            {isPrivate ? "仅自己可见" : "公开"}
          </span>
        </div>
      </div>

      {checkin.note ? (
        <p
          className={`mt-3 whitespace-pre-wrap break-words text-sm leading-relaxed text-ink ${
            compact ? "line-clamp-4" : ""
          }`}
        >
          {checkin.note}
        </p>
      ) : null}

      {checkin.hasImage && checkin.imageUrl ? (
        <a
          href={checkin.imageUrl}
          target="_blank"
          rel="noreferrer"
          className="mt-3 block overflow-hidden rounded-xl border border-line bg-paper/60"
        >
          <img
            src={checkin.imageUrl}
            alt={`${checkin.author.displayName} 的打卡图片`}
            loading="lazy"
            className={`w-full object-cover ${
              compact ? "max-h-44" : "max-h-72"
            }`}
          />
        </a>
      ) : null}
    </article>
  );
}
