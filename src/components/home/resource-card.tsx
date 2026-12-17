import { FileText } from "lucide-react";
import Link from "next/link";
import {
  RESOURCE_CATEGORY_LABELS,
  countCharacters,
  excerpt,
  formatFileSize,
  parseTags,
} from "@/lib/format";
import {
  ANSWER_STATUS_LABELS,
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMAT_LABELS,
} from "@/lib/library/labels";

export type ResourceCardData = {
  id: string;
  title: string;
  category: string;
  tags: string;
  semester: string | null;
  fileName: string | null;
  fileSize: number | null;
  mimeType: string | null;
  extractedText: string;
  format?: string | null;
  materialType?: string | null;
  answerStatus?: string | null;
  subject?: { id: string; name: string } | null;
  course?: { id?: string; title: string } | null;
};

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

export function ResourceCard({ resource }: { resource: ResourceCardData }) {
  const tags = parseTags(resource.tags);
  const categoryLabel =
    RESOURCE_CATEGORY_LABELS[resource.category] ?? resource.category;
  const categoryStyle =
    CATEGORY_STYLES[resource.category] ?? "bg-paper-deep text-ink-soft";
  const textPreview = excerpt(resource.extractedText, 90);
  const wordCount = countCharacters(resource.extractedText);
  const fileMeta = [resource.fileName, formatFileSize(resource.fileSize)]
    .filter(Boolean)
    .join(" · ");

  const formatLabel = resource.format
    ? (RESOURCE_FORMAT_LABELS[
        resource.format as keyof typeof RESOURCE_FORMAT_LABELS
      ] ?? resource.format)
    : null;
  const materialTypeLabel = resource.materialType
    ? (MATERIAL_TYPE_LABELS[
        resource.materialType as keyof typeof MATERIAL_TYPE_LABELS
      ] ?? resource.materialType)
    : null;
  const answerStatusLabel = resource.answerStatus
    ? (ANSWER_STATUS_LABELS[
        resource.answerStatus as keyof typeof ANSWER_STATUS_LABELS
      ] ?? resource.answerStatus)
    : null;
  const answerStatusStyle = resource.answerStatus
    ? (ANSWER_STATUS_STYLES[resource.answerStatus] ??
      "bg-paper-deep text-ink-soft")
    : "";

  return (
    <article className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-accent/30 hover:shadow-md">
      <div className="flex flex-wrap items-center gap-1.5">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${categoryStyle}`}
        >
          {categoryLabel}
        </span>
        {formatLabel ? (
          <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[11px] font-medium text-ink-soft">
            {formatLabel}
          </span>
        ) : null}
        {materialTypeLabel ? (
          <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent-deep">
            {materialTypeLabel}
          </span>
        ) : null}
        {answerStatusLabel ? (
          <span
            className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${answerStatusStyle}`}
          >
            {answerStatusLabel}
          </span>
        ) : null}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
        {resource.subject ? <span>科目：{resource.subject.name}</span> : null}
        <span>{resource.course ? resource.course.title : "通用"}</span>
        {resource.semester ? (
          <>
            <span className="text-line" aria-hidden="true">
              ·
            </span>
            <span>{resource.semester}</span>
          </>
        ) : null}
      </div>

      <h4 className="mt-2.5 font-serif text-base font-semibold leading-snug text-ink">
        <Link
          href={`/library/${resource.id}`}
          className="underline-offset-4 transition hover:text-accent hover:underline"
        >
          {resource.title}
        </Link>
      </h4>

      {tags.length > 0 ? (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {tags.map((tag) => (
            <span
              key={tag}
              className="rounded-md bg-paper-deep/80 px-2 py-0.5 text-xs text-ink-soft"
            >
              #{tag}
            </span>
          ))}
        </div>
      ) : null}

      <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-soft">
        {textPreview || "暂无预提取正文"}
      </p>

      <div className="mt-auto pt-4">
        {fileMeta ? (
          <p className="flex items-center gap-1.5 text-xs text-ink-soft">
            <FileText className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span className="truncate">{fileMeta}</span>
          </p>
        ) : null}
        <p className="mt-1.5 text-xs text-ink-soft">
          预提取正文约{" "}
          <span className="font-medium text-accent">{wordCount}</span> 字
        </p>
      </div>
    </article>
  );
}
