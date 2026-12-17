"use client";

import { FileText, Upload } from "lucide-react";
import Link from "next/link";
import type { ResourceListItem } from "@/lib/library/queries";
import {
  ANSWER_STATUS_LABELS,
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMAT_LABELS,
} from "@/lib/library/labels";
import {
  RESOURCE_CATEGORY_LABELS,
  excerpt,
  formatFileSize,
} from "@/lib/format";
import { FavoriteButton } from "./favorite-button";

const CATEGORY_STYLES: Record<string, string> = {
  COURSE_MATERIAL: "bg-accent/10 text-accent",
  BOOK_ARTICLE: "bg-sage/15 text-[#4f6f5e]",
  GENERAL: "bg-gold/25 text-[#7a5c22]",
};

const ANSWER_STATUS_STYLES: Record<string, string> = {
  WITH_ANSWER: "bg-sage/15 text-[#4f6f5e]",
  PARTIAL_ANSWER: "bg-gold/25 text-[#7a5c22]",
  WITHOUT_ANSWER: "bg-danger/10 text-danger",
  NOT_APPLICABLE: "bg-paper-deep text-ink-soft",
};

const FORMAT_STYLES: Record<string, string> = {
  PDF: "bg-[#b4544a]/10 text-danger",
  TXT: "bg-paper-deep text-ink-soft",
  DOCX: "bg-[#4a6fa5]/10 text-[#4a6fa5]",
  MARKDOWN: "bg-sage/10 text-[#4f6f5e]",
  HTML: "bg-[#c07a3a]/10 text-[#a0612a]",
  IMAGES: "bg-gold/20 text-[#7a5c22]",
};

export function LibraryResourceCard({
  resource,
  onFavoriteChange,
}: {
  resource: ResourceListItem;
  onFavoriteChange?: (
    resourceId: string,
    isFavorite: boolean,
    favoriteCount: number,
  ) => void;
}) {
  const categoryStyle =
    CATEGORY_STYLES[resource.category] ?? "bg-paper-deep text-ink-soft";
  const formatStyle =
    FORMAT_STYLES[resource.format] ?? "bg-paper-deep text-ink-soft";
  const answerStyle =
    ANSWER_STATUS_STYLES[resource.answerStatus] ??
    "bg-paper-deep text-ink-soft";

  const fileMeta = [resource.fileName, formatFileSize(resource.fileSize)]
    .filter(Boolean)
    .join(" · ");
  const summary =
    resource.description?.trim() ||
    resource.fileName ||
    "上传者暂未填写简介";

  return (
    <article className="flex h-full flex-col rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md">
      <div className="flex items-start justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${categoryStyle}`}
          >
            {RESOURCE_CATEGORY_LABELS[resource.category] ?? resource.category}
          </span>
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${formatStyle}`}
          >
            {RESOURCE_FORMAT_LABELS[resource.format] ?? resource.format}
          </span>
          <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent-deep">
            {MATERIAL_TYPE_LABELS[resource.materialType] ?? resource.materialType}
          </span>
        </div>
        <FavoriteButton
          resourceId={resource.id}
          initialFavorite={resource.isFavorite}
          initialCount={resource.favoriteCount}
          onFavoriteChange={onFavoriteChange}
        />
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
        <span
          className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${answerStyle}`}
        >
          {ANSWER_STATUS_LABELS[resource.answerStatus] ?? resource.answerStatus}
        </span>
        {resource.semester ? <span>{resource.semester}</span> : null}
        {resource.subject ? (
          <span className="truncate">科目：{resource.subject.name}</span>
        ) : null}
        {resource.course ? (
          <Link
            href={`/library/courses/${resource.course.id}`}
            className="max-w-full truncate underline-offset-4 hover:text-accent hover:underline"
          >
            {resource.course.title}
          </Link>
        ) : null}
      </div>

      <h3 className="mt-2.5 font-serif text-base font-semibold leading-snug text-ink">
        <Link
          href={`/library/${resource.id}`}
          className="underline-offset-4 transition hover:text-accent hover:underline"
        >
          {resource.title}
        </Link>
      </h3>

      <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-soft">
        {excerpt(summary, 96)}
      </p>

      {resource.tags.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {resource.tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-paper-deep/80 px-2 py-0.5 text-xs text-ink-soft"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      <div className="mt-auto space-y-1.5 border-t border-line/70 pt-4 text-xs text-ink-soft">
        {fileMeta ? (
          <p className="flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{fileMeta}</span>
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5">
            <Upload className="h-3.5 w-3.5" aria-hidden="true" />
            {resource.uploader.displayName}
          </span>
          {typeof resource.pageCount === "number" ? (
            <span>共 {resource.pageCount} 页</span>
          ) : null}
        </div>
      </div>
    </article>
  );
}
