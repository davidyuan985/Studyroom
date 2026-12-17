"use client";

import { Download, FileText, UserRound } from "lucide-react";
import Link from "next/link";
import {
  ANSWER_STATUS_LABELS,
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMAT_LABELS,
} from "@/lib/library/labels";
import type { ResourceListItem } from "@/lib/library/queries";
import { formatFileSize } from "@/lib/format";
import { FavoriteButton } from "./favorite-button";

export function CourseResourceItem({
  resource,
}: {
  resource: ResourceListItem;
}) {
  return (
    <li className="rounded-xl border border-line bg-paper/40 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <Link
            href={`/library/${resource.id}`}
            className="font-medium text-ink underline-offset-4 transition hover:text-accent hover:underline"
          >
            {resource.title}
          </Link>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-[11px] text-ink-soft">
            <span className="rounded-full bg-paper-deep px-2 py-0.5 font-medium">
              {RESOURCE_FORMAT_LABELS[resource.format] ?? resource.format}
            </span>
            <span className="rounded-full bg-accent/10 px-2 py-0.5 font-medium text-accent-deep">
              {MATERIAL_TYPE_LABELS[resource.materialType] ??
                resource.materialType}
            </span>
            {resource.answerStatus !== "NOT_APPLICABLE" ? (
              <span className="rounded-full bg-gold/20 px-2 py-0.5 font-medium text-[#7a5c22]">
                {ANSWER_STATUS_LABELS[resource.answerStatus] ??
                  resource.answerStatus}
              </span>
            ) : null}
            {resource.fileName ? (
              <span className="inline-flex items-center gap-1">
                <FileText className="h-3 w-3" aria-hidden="true" />
                {formatFileSize(resource.fileSize)}
              </span>
            ) : null}
          </div>
        </div>
        <FavoriteButton
          resourceId={resource.id}
          initialFavorite={resource.isFavorite}
          initialCount={resource.favoriteCount}
        />
      </div>

      <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-ink-soft">
        <span className="inline-flex items-center gap-1">
          <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
          {resource.uploader.displayName}
        </span>
        {resource.hasFile ? (
          <a
            href={`/api/resources/${resource.id}/download`}
            className="inline-flex items-center gap-1 font-medium text-accent underline-offset-4 hover:underline"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            下载
          </a>
        ) : (
          <span className="text-ink-soft/70">暂无原文件</span>
        )}
      </div>
    </li>
  );
}
