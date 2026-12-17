"use client";

import { RotateCcw, Search, Star } from "lucide-react";
import { useMemo } from "react";
import {
  ANSWER_STATUS_LABELS,
  ANSWER_STATUSES,
  MATERIAL_TYPES,
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMATS,
  RESOURCE_FORMAT_LABELS,
  type AnswerStatusValue,
  type MaterialTypeValue,
  type ResourceFormatValue,
} from "@/lib/library/labels";
import type {
  CourseDto,
  ResourceFilterValues,
  SubjectDto,
} from "@/lib/library/queries";

type FilterBarProps = {
  filters: ResourceFilterValues;
  keyword: string;
  onKeywordChange: (value: string) => void;
  semesters: string[];
  subjects: SubjectDto[];
  courses: CourseDto[];
  loading?: boolean;
  onApply: (next: ResourceFilterValues) => void;
};

const selectClass =
  "rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink outline-none transition focus:border-accent/60";

export function FilterBar({
  filters,
  keyword,
  onKeywordChange,
  semesters,
  subjects,
  courses,
  loading = false,
  onApply,
}: FilterBarProps) {
  const visibleCourses = useMemo(() => {
    if (!filters.subjectId) return courses;
    return courses.filter((course) => course.subject?.id === filters.subjectId);
  }, [courses, filters.subjectId]);

  const apply = (patch: Partial<ResourceFilterValues>) => {
    onApply({ ...filters, ...patch, page: 1 });
  };

  const toggleMaterialType = (value: MaterialTypeValue) => {
    const next = filters.materialType.includes(value)
      ? filters.materialType.filter((item) => item !== value)
      : [...filters.materialType, value];
    apply({ materialType: next });
  };

  const toggleAnswerStatus = (value: AnswerStatusValue) => {
    const next = filters.answerStatus.includes(value)
      ? filters.answerStatus.filter((item) => item !== value)
      : [...filters.answerStatus, value];
    apply({ answerStatus: next });
  };

  const handleReset = () => {
    onKeywordChange("");
    onApply({
      materialType: [],
      answerStatus: [],
      format: [],
      favorite: false,
      page: 1,
      pageSize: filters.pageSize,
    });
  };

  return (
    <div className="rounded-2xl border border-line bg-card/80 p-4 shadow-sm sm:p-5">
      <form
        className="flex flex-wrap items-center gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          apply({ q: keyword.trim() || undefined });
        }}
      >
        <div className="relative min-w-0 flex-1 basis-full sm:basis-64">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft"
            aria-hidden="true"
          />
          <input
            type="search"
            value={keyword}
            onChange={(event) => onKeywordChange(event.target.value)}
            placeholder="搜索标题、简介、标签、科目别名或原文件名"
            aria-label="关键词搜索"
            className="w-full rounded-xl border border-line bg-card py-2 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-accent/60"
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-60"
        >
          搜索
        </button>

        <select
          aria-label="按学期筛选"
          value={filters.semester ?? ""}
          onChange={(event) =>
            apply({ semester: event.target.value || undefined })
          }
          className={`${selectClass} max-w-full`}
        >
          <option value="">全部学期</option>
          {semesters.map((semester) => (
            <option key={semester} value={semester}>
              {semester}
            </option>
          ))}
        </select>

        <select
          aria-label="按格式筛选"
          value={filters.format[0] ?? ""}
          onChange={(event) =>
            apply({
              format: event.target.value
                ? [event.target.value as ResourceFormatValue]
                : [],
            })
          }
          className={`${selectClass} max-w-full`}
        >
          <option value="">全部格式</option>
          {RESOURCE_FORMATS.map((format) => (
            <option key={format} value={format}>
              {RESOURCE_FORMAT_LABELS[format]}
            </option>
          ))}
        </select>

        <select
          aria-label="按科目筛选"
          value={filters.subjectId ?? ""}
          onChange={(event) =>
            apply({
              subjectId: event.target.value || undefined,
              courseId: undefined,
            })
          }
          className={`${selectClass} max-w-full`}
        >
          <option value="">全部科目</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>

        <select
          aria-label="按课程筛选"
          value={filters.courseId ?? ""}
          onChange={(event) =>
            apply({ courseId: event.target.value || undefined })
          }
          className={`${selectClass} max-w-full`}
        >
          <option value="">全部课程</option>
          {visibleCourses.map((course) => (
            <option key={course.id} value={course.id}>
              {course.title}
            </option>
          ))}
        </select>

        <button
          type="button"
          aria-pressed={filters.favorite}
          onClick={() => apply({ favorite: !filters.favorite })}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm transition ${
            filters.favorite
              ? "border-gold/60 bg-gold/20 text-accent-deep"
              : "border-line bg-card text-ink-soft hover:border-gold/50 hover:text-accent-deep"
          }`}
        >
          <Star
            className="h-4 w-4"
            aria-hidden="true"
            fill={filters.favorite ? "currentColor" : "none"}
          />
          仅看我的收藏
        </button>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line px-3 py-2 text-sm text-ink-soft transition hover:border-accent/50 hover:text-accent"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          重置筛选
        </button>
      </form>

      <div className="mt-4 space-y-3 border-t border-line/70 pt-4">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-soft">资料类型</span>
          {MATERIAL_TYPES.map((type) => {
            const active = filters.materialType.includes(type);
            return (
              <button
                key={type}
                type="button"
                aria-pressed={active}
                onClick={() => toggleMaterialType(type)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-paper/60 text-ink-soft hover:border-accent/50 hover:text-accent"
                }`}
              >
                {MATERIAL_TYPE_LABELS[type]}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-ink-soft">答案状态</span>
          {ANSWER_STATUSES.map((status) => {
            const active = filters.answerStatus.includes(status);
            return (
              <button
                key={status}
                type="button"
                aria-pressed={active}
                onClick={() => toggleAnswerStatus(status)}
                className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                  active
                    ? "border-accent bg-accent text-white"
                    : "border-line bg-paper/60 text-ink-soft hover:border-accent/50 hover:text-accent"
                }`}
              >
                {ANSWER_STATUS_LABELS[status]}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
