"use client";

import {
  ArrowLeft,
  BookOpen,
  Loader2,
  Plus,
  Search,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { CourseDto, SubjectDto } from "@/lib/library/queries";
import { FollowButton } from "./follow-button";

const FOLLOWED_SUBJECTS = "__followed__";

const COLOR_PRESETS = [
  "#8C6A4A",
  "#6B8E7B",
  "#4A6FA5",
  "#C9A86A",
  "#B4544A",
  "#7A6BA8",
];

const inputClass =
  "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-accent/60 disabled:opacity-60";

type CourseFilters = {
  subjectFilter: string;
  followedOnly: boolean;
  q: string;
};

type CourseCenterProps = {
  initialSubjects: SubjectDto[];
  initialCourses: CourseDto[];
  initialFilters: CourseFilters;
};

function buildQuery(filters: CourseFilters, forApi = false): string {
  const params = new URLSearchParams();
  if (filters.subjectFilter === FOLLOWED_SUBJECTS) {
    if (!forApi) params.set("subjectId", "followed");
  } else if (filters.subjectFilter) {
    params.set("subjectId", filters.subjectFilter);
  }
  if (filters.followedOnly) params.set("followed", "1");
  if (filters.q) params.set("q", filters.q);
  return params.toString();
}

export function CourseCenter({
  initialSubjects,
  initialCourses,
  initialFilters,
}: CourseCenterProps) {
  const [subjects, setSubjects] = useState<SubjectDto[]>(initialSubjects);
  const [courses, setCourses] = useState<CourseDto[]>(initialCourses);
  const [filters, setFilters] = useState<CourseFilters>(initialFilters);
  const [keyword, setKeyword] = useState(initialFilters.q);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  // 新建科目表单
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [subjectName, setSubjectName] = useState("");
  const [subjectAliases, setSubjectAliases] = useState("");
  const [subjectDescription, setSubjectDescription] = useState("");
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [savingSubject, setSavingSubject] = useState(false);

  // 新建课程表单
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseTitle, setCourseTitle] = useState("");
  const [courseSubjectId, setCourseSubjectId] = useState(
    initialSubjects[0]?.id ?? "",
  );
  const [courseCode, setCourseCode] = useState("");
  const [courseSemester, setCourseSemester] = useState("");
  const [courseDescription, setCourseDescription] = useState("");
  const [courseColor, setCourseColor] = useState(COLOR_PRESETS[0]);
  const [courseIcon, setCourseIcon] = useState("");
  const [courseError, setCourseError] = useState<string | null>(null);
  const [savingCourse, setSavingCourse] = useState(false);

  useEffect(() => {
    return () => abortRef.current?.abort();
  }, []);

  const fetchLists = useCallback(
    async (nextFilters: CourseFilters) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;
      setLoading(true);
      setError(null);
      try {
        const query = buildQuery(nextFilters, true);
        const [coursesRes, subjectsRes] = await Promise.all([
          fetch(`/api/courses${query ? `?${query}` : ""}`, {
            signal: controller.signal,
            cache: "no-store",
          }),
          fetch("/api/subjects", {
            signal: controller.signal,
            cache: "no-store",
          }),
        ]);
        const coursesData = (await coursesRes.json().catch(() => null)) as
          | { items?: CourseDto[]; error?: string }
          | null;
        const subjectsData = (await subjectsRes.json().catch(() => null)) as
          | { items?: SubjectDto[]; error?: string }
          | null;
        if (!coursesRes.ok || !coursesData?.items) {
          throw new Error(coursesData?.error ?? "加载课程失败");
        }
        if (!subjectsRes.ok || !subjectsData?.items) {
          throw new Error(subjectsData?.error ?? "加载科目失败");
        }
        setSubjects(subjectsData.items);
        let items = coursesData.items;
        if (nextFilters.subjectFilter === FOLLOWED_SUBJECTS) {
          const followedIds = new Set(
            subjectsData.items
              .filter((subject) => subject.isFollowed)
              .map((subject) => subject.id),
          );
          items = items.filter(
            (course) => course.subject && followedIds.has(course.subject.id),
          );
        }
        setCourses(items);
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        setError(err instanceof Error ? err.message : "加载课程失败");
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
          abortRef.current = null;
        }
      }
    },
    [],
  );

  const applyFilters = (next: CourseFilters) => {
    setFilters(next);
    const query = buildQuery(next);
    window.history.replaceState(
      null,
      "",
      `/library/courses${query ? `?${query}` : ""}`,
    );
    void fetchLists(next);
  };

  const reload = (nextFilters: CourseFilters = filters) => {
    void fetchLists(nextFilters);
  };

  const handleCreateSubject = async () => {
    if (savingSubject) return;
    setSubjectError(null);
    setNotice(null);
    if (!subjectName.trim()) {
      setSubjectError("请输入科目名称");
      return;
    }
    setSavingSubject(true);
    try {
      const response = await fetch("/api/subjects", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: subjectName,
          aliases: subjectAliases,
          description: subjectDescription,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { subject?: SubjectDto; error?: string }
        | null;
      if (!response.ok || !data?.subject) {
        throw new Error(data?.error ?? "创建科目失败");
      }
      setSubjectName("");
      setSubjectAliases("");
      setSubjectDescription("");
      setShowSubjectForm(false);
      setNotice(`已创建科目「${data.subject.name}」并自动关注`);
      if (!courseSubjectId) setCourseSubjectId(data.subject.id);
      const nextFilters = { subjectFilter: "", followedOnly: false, q: "" };
      setKeyword("");
      setFilters(nextFilters);
      window.history.replaceState(null, "", "/library/courses");
      void fetchLists(nextFilters);
    } catch (err) {
      setSubjectError(err instanceof Error ? err.message : "创建科目失败");
    } finally {
      setSavingSubject(false);
    }
  };

  const handleCreateCourse = async () => {
    if (savingCourse) return;
    setCourseError(null);
    setNotice(null);
    if (!courseSubjectId) {
      setCourseError("请选择所属科目");
      return;
    }
    if (!courseTitle.trim()) {
      setCourseError("请输入课程名称");
      return;
    }
    setSavingCourse(true);
    try {
      const response = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle,
          subjectId: courseSubjectId,
          code: courseCode,
          semester: courseSemester,
          description: courseDescription,
          color: courseColor,
          icon: courseIcon,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { course?: CourseDto; error?: string }
        | null;
      if (!response.ok || !data?.course) {
        throw new Error(data?.error ?? "创建课程失败");
      }
      setCourseTitle("");
      setCourseCode("");
      setCourseSemester("");
      setCourseDescription("");
      setCourseIcon("");
      setShowCourseForm(false);
      setNotice(`已创建课程「${data.course.title}」并自动关注`);
      const nextFilters = { subjectFilter: "", followedOnly: false, q: "" };
      setKeyword("");
      setFilters(nextFilters);
      window.history.replaceState(null, "", "/library/courses");
      void fetchLists(nextFilters);
    } catch (err) {
      setCourseError(err instanceof Error ? err.message : "创建课程失败");
    } finally {
      setSavingCourse(false);
    }
  };

  const handleCourseFollowChange = (
    courseId: string,
    isFollowing: boolean,
    followerCount: number,
  ) => {
    setCourses((prev) => {
      const updated = prev.map((course) =>
        course.id === courseId
          ? { ...course, isFollowed: isFollowing, followerCount }
          : course,
      );
      return filters.followedOnly && !isFollowing
        ? updated.filter((course) => course.id !== courseId)
        : updated;
    });
  };

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            返回资料库
          </Link>
          <h1 className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            课程中心
          </h1>
          <p className="mt-1.5 text-sm text-ink-soft">
            按科目浏览社区课程，关注感兴趣的课程，或创建自己的科目与课程。
          </p>
        </div>
        <Link
          href="/library/upload"
          className="inline-flex items-center gap-1.5 self-start rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep"
        >
          <UploadCloud className="h-4 w-4" aria-hidden="true" />
          上传资料
        </Link>
      </div>

      {notice ? (
        <div className="rounded-xl border border-sage/40 bg-sage/10 px-4 py-3 text-sm text-[#3f5e4d]">
          {notice}
        </div>
      ) : null}

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setShowSubjectForm((prev) => !prev);
            setSubjectError(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-4 py-2 text-sm font-medium text-ink transition hover:border-accent/50 hover:text-accent"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          新建科目
        </button>
        <button
          type="button"
          onClick={() => {
            setShowCourseForm((prev) => !prev);
            setCourseError(null);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-4 py-2 text-sm font-medium text-ink transition hover:border-accent/50 hover:text-accent"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          新建课程
        </button>
      </div>

      {showSubjectForm ? (
        <section className="space-y-3 rounded-2xl border border-line bg-card p-5 shadow-sm">
          <h2 className="font-serif text-base font-semibold text-ink">新建科目</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <input
              type="text"
              value={subjectName}
              onChange={(event) => setSubjectName(event.target.value)}
              placeholder="科目名称（1–30 字）"
              aria-label="科目名称"
              className={inputClass}
              disabled={savingSubject}
            />
            <input
              type="text"
              value={subjectAliases}
              onChange={(event) => setSubjectAliases(event.target.value)}
              placeholder="别名，用逗号分隔（可选，最多 10 个）"
              aria-label="科目别名"
              className={inputClass}
              disabled={savingSubject}
            />
            <input
              type="text"
              value={subjectDescription}
              onChange={(event) => setSubjectDescription(event.target.value)}
              placeholder="科目简介（可选）"
              aria-label="科目简介"
              className={`${inputClass} sm:col-span-2`}
              disabled={savingSubject}
            />
          </div>
          {subjectError ? (
            <p role="alert" className="text-sm text-danger">
              {subjectError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCreateSubject()}
              disabled={savingSubject}
              className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-60"
            >
              {savingSubject ? "创建中…" : "保存科目"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowSubjectForm(false);
                setSubjectError(null);
              }}
              className="rounded-xl border border-line px-4 py-2 text-sm text-ink-soft"
            >
              取消
            </button>
          </div>
        </section>
      ) : null}

      {showCourseForm ? (
        <section className="space-y-3 rounded-2xl border border-line bg-card p-5 shadow-sm">
          <h2 className="font-serif text-base font-semibold text-ink">新建课程</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              aria-label="课程所属科目"
              value={courseSubjectId}
              onChange={(event) => setCourseSubjectId(event.target.value)}
              className={inputClass}
              disabled={savingCourse}
            >
              <option value="">请选择所属科目</option>
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
            <input
              type="text"
              value={courseTitle}
              onChange={(event) => setCourseTitle(event.target.value)}
              placeholder="课程名称（必填）"
              aria-label="课程名称"
              className={inputClass}
              disabled={savingCourse}
            />
            <input
              type="text"
              value={courseCode}
              onChange={(event) => setCourseCode(event.target.value)}
              placeholder="课程代码（可选）"
              aria-label="课程代码"
              className={inputClass}
              disabled={savingCourse}
            />
            <input
              type="text"
              value={courseSemester}
              onChange={(event) => setCourseSemester(event.target.value)}
              placeholder="学期（可选）"
              aria-label="课程学期"
              className={inputClass}
              disabled={savingCourse}
            />
            <input
              type="text"
              value={courseDescription}
              onChange={(event) => setCourseDescription(event.target.value)}
              placeholder="课程简介（可选）"
              aria-label="课程简介"
              className={`${inputClass} sm:col-span-2`}
              disabled={savingCourse}
            />
            <div className="space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">颜色</span>
              <div className="flex flex-wrap items-center gap-2">
                {COLOR_PRESETS.map((color) => (
                  <button
                    key={color}
                    type="button"
                    aria-label={`选择颜色 ${color}`}
                    aria-pressed={courseColor === color}
                    onClick={() => setCourseColor(color)}
                    className={`h-7 w-7 rounded-full border-2 transition ${
                      courseColor === color
                        ? "border-ink scale-110"
                        : "border-transparent"
                    }`}
                    style={{ backgroundColor: color }}
                  />
                ))}
              </div>
            </div>
            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">
                图标（emoji，可选）
              </span>
              <input
                type="text"
                value={courseIcon}
                onChange={(event) => setCourseIcon(event.target.value)}
                placeholder="例如：📘"
                aria-label="课程图标"
                className={inputClass}
                disabled={savingCourse}
              />
            </label>
          </div>
          {courseError ? (
            <p role="alert" className="text-sm text-danger">
              {courseError}
            </p>
          ) : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => void handleCreateCourse()}
              disabled={savingCourse}
              className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-60"
            >
              {savingCourse ? "创建中…" : "保存课程"}
            </button>
            <button
              type="button"
              onClick={() => {
                setShowCourseForm(false);
                setCourseError(null);
              }}
              className="rounded-xl border border-line px-4 py-2 text-sm text-ink-soft"
            >
              取消
            </button>
          </div>
        </section>
      ) : null}

      <div className="space-y-3 rounded-2xl border border-line bg-card/80 p-4 shadow-sm sm:p-5">
        <form
          className="flex flex-wrap items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            applyFilters({ ...filters, q: keyword.trim() });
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
              onChange={(event) => setKeyword(event.target.value)}
              placeholder="按课程名称搜索"
              aria-label="搜索课程"
              className="w-full rounded-xl border border-line bg-card py-2 pl-9 pr-3 text-sm text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-accent/60"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-deep disabled:opacity-60"
          >
            搜索
          </button>
          <button
            type="button"
            aria-pressed={filters.followedOnly}
            onClick={() =>
              applyFilters({ ...filters, followedOnly: !filters.followedOnly })
            }
            className={`rounded-xl border px-3 py-2 text-sm transition ${
              filters.followedOnly
                ? "border-accent bg-accent text-white"
                : "border-line bg-card text-ink-soft hover:border-accent/50 hover:text-accent"
            }`}
          >
            只看我关注的课程
          </button>
          {(filters.q || filters.followedOnly || filters.subjectFilter) ? (
            <button
              type="button"
              onClick={() => {
                setKeyword("");
                applyFilters({ subjectFilter: "", followedOnly: false, q: "" });
              }}
              className="rounded-xl border border-line px-3 py-2 text-sm text-ink-soft transition hover:border-accent/50 hover:text-accent"
            >
              重置筛选
            </button>
          ) : null}
        </form>

        <div className="flex flex-wrap items-center gap-2 border-t border-line/70 pt-3">
          <span className="text-xs font-medium text-ink-soft">科目</span>
          <button
            type="button"
            aria-pressed={filters.subjectFilter === ""}
            onClick={() => applyFilters({ ...filters, subjectFilter: "" })}
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              filters.subjectFilter === ""
                ? "border-accent bg-accent text-white"
                : "border-line bg-paper/60 text-ink-soft hover:border-accent/50 hover:text-accent"
            }`}
          >
            全部
          </button>
          <button
            type="button"
            aria-pressed={filters.subjectFilter === FOLLOWED_SUBJECTS}
            onClick={() =>
              applyFilters({ ...filters, subjectFilter: FOLLOWED_SUBJECTS })
            }
            className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
              filters.subjectFilter === FOLLOWED_SUBJECTS
                ? "border-accent bg-accent text-white"
                : "border-line bg-paper/60 text-ink-soft hover:border-accent/50 hover:text-accent"
            }`}
          >
            我关注的
          </button>
          {subjects.map((subject) => (
            <button
              key={subject.id}
              type="button"
              aria-pressed={filters.subjectFilter === subject.id}
              onClick={() =>
                applyFilters({ ...filters, subjectFilter: subject.id })
              }
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${
                filters.subjectFilter === subject.id
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-paper/60 text-ink-soft hover:border-accent/50 hover:text-accent"
              }`}
            >
              {subject.name}
              <span className="ml-1 opacity-70">{subject.followerCount}</span>
            </button>
          ))}
        </div>
      </div>

      {error ? (
        <div
          role="alert"
          className="flex items-center justify-between gap-2 rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
        >
          {error}
          <button
            type="button"
            onClick={() => reload()}
            className="text-xs underline underline-offset-4"
          >
            重试
          </button>
        </div>
      ) : null}

      <div className="flex items-center gap-2 text-sm text-ink-soft">
        共 <span className="font-medium text-ink">{courses.length}</span> 门课程
        {loading ? (
          <span className="inline-flex items-center gap-1 text-xs">
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            加载中…
          </span>
        ) : null}
      </div>

      {courses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-card/70 p-10 text-center">
          <BookOpen className="mx-auto h-8 w-8 text-accent/70" aria-hidden="true" />
          <p className="mt-3 font-serif text-lg font-semibold text-ink">
            还没有符合条件的课程
          </p>
          <p className="mt-1.5 text-sm text-ink-soft">
            可以调整筛选条件，或新建一门课程。
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3" data-testid="course-grid">
          {courses.map((course) => (
            <article
              key={course.id}
              className="flex h-full flex-col rounded-2xl border border-line border-t-4 bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
              style={{ borderTopColor: course.color }}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-start gap-3">
                  <span
                    className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-xl"
                    style={{ backgroundColor: `${course.color}22` }}
                    aria-hidden="true"
                  >
                    {course.icon || "📘"}
                  </span>
                  <div className="min-w-0">
                    <h3 className="font-serif text-base font-semibold leading-snug text-ink">
                      <Link
                        href={`/library/courses/${course.id}`}
                        className="underline-offset-4 transition hover:text-accent hover:underline"
                      >
                        {course.title}
                      </Link>
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-soft">
                      {course.subject ? <span>{course.subject.name}</span> : null}
                      {course.code ? <span>{course.code}</span> : null}
                      {course.semester ? <span>{course.semester}</span> : null}
                    </div>
                  </div>
                </div>
              </div>

              <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-ink-soft">
                {course.description?.trim() || "这门课程还没有简介。"}
              </p>

              <div className="mt-auto flex flex-wrap items-center justify-between gap-2 border-t border-line/70 pt-4 text-xs text-ink-soft">
                <span>
                  资料 <span className="font-medium text-ink">{course.resourceCount}</span>{" "}
                  份
                </span>
                <FollowButton
                  endpoint={`/api/courses/${course.id}/follow`}
                  initialFollowing={course.isFollowed}
                  initialCount={course.followerCount}
                  size="sm"
                  onChange={(isFollowing, followerCount) =>
                    handleCourseFollowChange(course.id, isFollowing, followerCount)
                  }
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
