import {
  ArrowLeft,
  Download,
  FileArchive,
  FileText,
  Layers,
  NotebookPen,
  UserRound,
} from "lucide-react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { FavoriteButton } from "@/components/library/favorite-button";
import { AiChatSidebar } from "@/components/reader/ai-chat-sidebar";
import { ResourceReader } from "@/components/reader/resource-reader";
import { getCurrentUser } from "@/lib/auth";
import {
  RESOURCE_CATEGORY_LABELS,
  formatFileSize,
} from "@/lib/format";
import {
  ANSWER_STATUS_LABELS,
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMAT_LABELS,
} from "@/lib/library/labels";
import { getResourceDetail } from "@/lib/library/queries";
import { buildQuestionSuggestions } from "@/lib/ai/text";

export const metadata = {
  title: "在线阅读 · 书房社区",
};

export default async function ResourceReaderPage({
  params,
}: {
  params: Promise<{ resourceId: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { resourceId } = await params;
  const resource = await getResourceDetail(resourceId, user.id);
  if (!resource) notFound();

  const hasAssets = resource.assets.length > 0;
  const isImages = resource.format === "IMAGES";
  const initialPage = Math.min(
    Math.max(1, resource.progress?.currentPage ?? 1),
    Math.max(1, resource.pageCount ?? 1),
  );
  const suggestions = buildQuestionSuggestions(resource.extractedText, resource.title);

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-8 pb-24 sm:px-6 sm:py-10 lg:pb-10">
      <Link
        href="/library"
        className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-accent"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        返回资料库
      </Link>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start xl:grid-cols-[minmax(0,1fr)_390px]">
        <div className="min-w-0 space-y-5">
      <header className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent">
                {RESOURCE_CATEGORY_LABELS[resource.category] ?? resource.category}
              </span>
              <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[11px] font-medium text-ink-soft">
                {RESOURCE_FORMAT_LABELS[resource.format] ?? resource.format}
              </span>
              <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent-deep">
                {MATERIAL_TYPE_LABELS[resource.materialType] ?? resource.materialType}
              </span>
              <span
                className={`rounded-full px-2 py-0.5 text-[11px] font-medium ${
                  resource.answerStatus === "WITH_ANSWER"
                    ? "bg-sage/15 text-[#4f6f5e]"
                    : resource.answerStatus === "PARTIAL_ANSWER"
                      ? "bg-gold/25 text-[#7a5c22]"
                      : resource.answerStatus === "WITHOUT_ANSWER"
                        ? "bg-danger/10 text-danger"
                        : "bg-paper-deep text-ink-soft"
                }`}
              >
                {ANSWER_STATUS_LABELS[resource.answerStatus] ?? resource.answerStatus}
              </span>
              {resource.semester ? (
                <span className="text-xs text-ink-soft">{resource.semester}</span>
              ) : null}
            </div>

            <h1 className="mt-3 font-serif text-xl font-semibold leading-snug text-ink sm:text-2xl">
              {resource.title}
            </h1>

            {resource.description ? (
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                {resource.description}
              </p>
            ) : null}

            <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-ink-soft">
              <span className="inline-flex items-center gap-1">
                <UserRound className="h-3.5 w-3.5" aria-hidden="true" />
                {resource.uploader.displayName}
              </span>
              {resource.subject ? (
                <span>科目：{resource.subject.name}</span>
              ) : null}
              {resource.course ? (
                <Link
                  href={`/library/courses/${resource.course.id}`}
                  className="underline-offset-4 hover:text-accent hover:underline"
                >
                  课程：{resource.course.title}
                </Link>
              ) : null}
              {resource.fileName ? (
                <span className="inline-flex items-center gap-1">
                  <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                  {resource.fileName} · {formatFileSize(resource.fileSize)}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1">
                <Layers className="h-3.5 w-3.5" aria-hidden="true" />共{" "}
                {resource.pageCount ?? 1} 页
              </span>
            </div>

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
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:flex-col sm:items-end">
            <FavoriteButton
              resourceId={resource.id}
              initialFavorite={resource.isFavorite}
              initialCount={resource.favoriteCount}
              size="md"
            />

            <Link
              href={`/notebook?resourceId=${resource.id}`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink transition hover:border-accent/50 hover:text-accent"
            >
              <NotebookPen className="h-4 w-4" aria-hidden="true" />
              Notebook Studio
            </Link>

            <div className="flex flex-wrap items-center gap-2">
              {hasAssets ? (
                <>
                  <a
                    href={`/api/resources/${resource.id}/download`}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    下载原文件
                  </a>
                  {isImages ? (
                    <a
                      href={`/api/resources/${resource.id}/download?format=zip`}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-sm font-medium text-ink transition hover:border-accent/50 hover:text-accent"
                    >
                      <FileArchive className="h-4 w-4" aria-hidden="true" />
                      下载 ZIP
                    </a>
                  ) : null}
                </>
              ) : (
                <button
                  type="button"
                  disabled
                  title="该资料暂无可用原文件"
                  className="inline-flex cursor-not-allowed items-center gap-1.5 rounded-xl border border-line px-4 py-2 text-sm text-ink-soft/60"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  暂无原文件
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <ResourceReader
        resourceId={resource.id}
        format={resource.format}
        pageCount={resource.pageCount ?? 1}
        initialPage={initialPage}
        assets={resource.assets}
        extractedText={resource.extractedText}
      />
        </div>

        <AiChatSidebar
          resourceId={resource.id}
          resourceTitle={resource.title}
          hasText={Boolean(resource.extractedText.trim())}
          suggestions={suggestions}
        />
      </div>
    </div>
  );
}
