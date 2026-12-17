"use client";

import { AlertCircle, ChevronLeft, ChevronRight, Loader2, Plus, School } from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { DEFAULT_PAGE_SIZE } from "@/lib/library/constants";
import type {
  CourseDto,
  ResourceFilterValues,
  ResourceListResult,
  SubjectDto,
} from "@/lib/library/queries";
import { FilterBar } from "./filter-bar";
import { LibraryResourceCard } from "./library-resource-card";

const CATEGORY_TABS = [
  { value: "COURSE_MATERIAL", label: "课程资料" },
  { value: "BOOK_ARTICLE", label: "书籍文章" },
  { value: "GENERAL", label: "通用资料" },
] as const;

type LibraryBrowserProps = {
  initialData: ResourceListResult;
  initialFilters: ResourceFilterValues;
  subjects: SubjectDto[];
  courses: CourseDto[];
};

function filtersToQueryString(filters: ResourceFilterValues): string {
  const params = new URLSearchParams();
  if (filters.category) params.set("category", filters.category);
  if (filters.q) params.set("q", filters.q);
  if (filters.semester) params.set("semester", filters.semester);
  if (filters.materialType.length > 0) {
    params.set("materialType", filters.materialType.join(","));
  }
  if (filters.answerStatus.length > 0) {
    params.set("answerStatus", filters.answerStatus.join(","));
  }
  if (filters.format.length > 0) params.set("format", filters.format.join(","));
  if (filters.subjectId) params.set("subjectId", filters.subjectId);
  if (filters.courseId) params.set("courseId", filters.courseId);
  if (filters.favorite) params.set("favorite", "1");
  if (filters.page > 1) params.set("page", String(filters.page));
  if (filters.pageSize !== DEFAULT_PAGE_SIZE) {
    params.set("pageSize", String(filters.pageSize));
  }
  return params.toString();
}

export function LibraryBrowser({
  initialData,
  initialFilters,
  subjects,
  courses,
}: LibraryBrowserProps) {
  const [data, setData] = useState(initialData);
  const [filters, setFilters] = useState(initialFilters);
  const [keyword, setKeyword] = useState(initialFilters.q ?? "");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const load = useCallback(async (next: ResourceFilterValues) => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setLoading(true);
    setError(null);

    try {
      const qs = filtersToQueryString(next);
      const response = await fetch(`/api/resources${qs ? `?${qs}` : ""}`, {
        signal: controller.signal,
        cache: "no-store",
      });
      const payload = (await response.json().catch(() => null)) as
        | (ResourceListResult & { error?: string })
        | null;
      if (!response.ok || !payload) {
        throw new Error(payload?.error ?? "加载资料失败");
      }
      setData(payload);
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
      setError(err instanceof Error ? err.message : "加载资料失败");
    } finally {
      if (abortRef.current === controller) {
        setLoading(false);
        abortRef.current = null;
      }
    }
  }, []);

  const applyFilters = (next: ResourceFilterValues) => {
    setFilters(next);
    const qs = filtersToQueryString(next);
    window.history.replaceState(null, "", `/library${qs ? `?${qs}` : ""}`);
    void load(next);
  };

  const handleFavoriteChange = (
    resourceId: string,
    isFavorite: boolean,
    favoriteCount: number,
  ) => {
    if (filters.favorite && !isFavorite) {
      const remaining = data.items.filter((item) => item.id !== resourceId);
      const nextPage =
        remaining.length === 0 && filters.page > 1
          ? filters.page - 1
          : filters.page;
      applyFilters({ ...filters, page: nextPage });
      return;
    }
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) =>
        item.id === resourceId
          ? { ...item, isFavorite, favoriteCount }
          : item,
      ),
    }));
  };

  const categoryCounts = data.facets.categoryCounts;

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-semibold text-ink sm:text-3xl">
            资料库
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            社区共享的课程资料、书籍文章与通用资料，按分区、科目和资料类型快速找到需要的内容。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/library/courses"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-4 py-2 text-sm font-medium text-ink transition hover:border-accent/50 hover:text-accent"
          >
            <School className="h-4 w-4" aria-hidden="true" />
            课程中心
          </Link>
          <Link
            href="/library/upload"
            className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            上传资料
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="资料分区">
        {CATEGORY_TABS.map((tab) => {
          const active = filters.category === tab.value;
          const count = categoryCounts[tab.value] ?? 0;
          return (
            <button
              key={tab.value}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() =>
                applyFilters({ ...filters, category: tab.value, page: 1 })
              }
              className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                active
                  ? "border-accent bg-accent text-white shadow-sm"
                  : "border-line bg-card text-ink-soft hover:border-accent/50 hover:text-accent"
              }`}
            >
              {tab.label}
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] ${
                  active ? "bg-white/20 text-white" : "bg-paper-deep text-ink-soft"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <FilterBar
        filters={filters}
        keyword={keyword}
        onKeywordChange={setKeyword}
        semesters={data.facets.semesters}
        subjects={subjects}
        courses={courses}
        loading={loading}
        onApply={applyFilters}
      />

      {error ? (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
          {error}
        </div>
      ) : null}

      <div className="flex items-center justify-between gap-2 text-sm text-ink-soft">
        <span>
          共 <span className="font-medium text-ink">{data.total}</span> 份资料
          {loading ? (
            <span className="ml-2 inline-flex items-center gap-1 text-xs">
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              加载中…
            </span>
          ) : null}
        </span>
        {filters.favorite ? (
          <span className="rounded-full bg-gold/20 px-2.5 py-0.5 text-xs font-medium text-accent-deep">
            仅看我的收藏
          </span>
        ) : null}
      </div>

      {data.items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card/70 p-10 text-center">
          <p className="font-serif text-lg font-semibold text-ink">
            没有找到符合条件的资料
          </p>
          <p className="mt-1.5 text-sm text-ink-soft">
            可以调整筛选条件，或者上传第一份资料分享给社区。
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 text-sm">
            <button
              type="button"
              onClick={() => {
                setKeyword("");
                applyFilters({
                  materialType: [],
                  answerStatus: [],
                  format: [],
                  favorite: false,
                  page: 1,
                  pageSize: filters.pageSize,
                });
              }}
              className="rounded-xl border border-line px-4 py-2 text-ink transition hover:border-accent/50 hover:text-accent"
            >
              重置筛选
            </button>
            <Link
              href="/library/upload"
              className="rounded-xl bg-accent px-4 py-2 font-medium text-white transition hover:bg-accent-deep"
            >
              上传第一份资料
            </Link>
          </div>
        </div>
      ) : (
        <div
          className={`grid gap-4 sm:grid-cols-2 lg:grid-cols-3 ${
            loading ? "opacity-70" : ""
          }`}
          data-testid="library-grid"
        >
          {data.items.map((resource) => (
            <LibraryResourceCard
              key={resource.id}
              resource={resource}
              onFavoriteChange={handleFavoriteChange}
            />
          ))}
        </div>
      )}

      {data.totalPages > 1 ? (
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            disabled={filters.page <= 1 || loading}
            onClick={() =>
              applyFilters({ ...filters, page: Math.max(1, filters.page - 1) })
            }
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-card px-3 py-1.5 text-sm text-ink transition hover:border-accent/50 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            上一页
          </button>
          <span className="text-sm text-ink-soft">
            第 {data.page} / {data.totalPages} 页
          </span>
          <button
            type="button"
            disabled={filters.page >= data.totalPages || loading}
            onClick={() =>
              applyFilters({
                ...filters,
                page: Math.min(data.totalPages, filters.page + 1),
              })
            }
            className="inline-flex items-center gap-1 rounded-xl border border-line bg-card px-3 py-1.5 text-sm text-ink transition hover:border-accent/50 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            下一页
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
