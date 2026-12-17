import { FileText } from "lucide-react";
import {
  RESOURCE_CATEGORY_LABELS,
  countCharacters,
  excerpt,
  formatFileSize,
  parseTags,
} from "@/lib/format";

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
  course: { title: string } | null;
};

const CATEGORY_STYLES: Record<string, string> = {
  COURSE_MATERIAL: "bg-accent/10 text-accent",
  BOOK_ARTICLE: "bg-sage/15 text-[#4f6f5e]",
  GENERAL: "bg-gold/25 text-[#7a5c22]",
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

  return (
    <article className="flex flex-col rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${categoryStyle}`}
        >
          {categoryLabel}
        </span>
        <span className="text-xs text-ink-soft">
          {resource.course ? resource.course.title : "通用"}
        </span>
        {resource.semester ? (
          <>
            <span className="text-line" aria-hidden="true">
              ·
            </span>
            <span className="text-xs text-ink-soft">{resource.semester}</span>
          </>
        ) : null}
      </div>

      <h4 className="mt-2.5 font-serif text-base font-semibold leading-snug text-ink">
        {resource.title}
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
