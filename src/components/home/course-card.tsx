export type CourseCardData = {
  id: string;
  title: string;
  code: string | null;
  description: string | null;
  color: string;
  icon: string | null;
  semester: string | null;
};

export function CourseCard({
  course,
  resourceCount,
}: {
  course: CourseCardData;
  resourceCount: number;
}) {
  const meta = [course.code, course.semester].filter(Boolean).join(" · ");

  return (
    <article className="relative overflow-hidden rounded-2xl border border-line bg-card p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
      <span
        className="absolute inset-x-0 top-0 h-1.5"
        style={{ backgroundColor: course.color }}
        aria-hidden="true"
      />
      <div className="flex items-start gap-3">
        <span
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-paper-deep text-xl"
          aria-hidden="true"
        >
          {course.icon ?? "📚"}
        </span>
        <div className="min-w-0">
          <h4 className="font-serif text-lg font-semibold leading-snug text-ink">
            {course.title}
          </h4>
          {meta ? (
            <p className="mt-0.5 text-xs text-ink-soft">{meta}</p>
          ) : null}
        </div>
      </div>

      {course.description ? (
        <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink-soft">
          {course.description}
        </p>
      ) : null}

      <p className="mt-4 text-xs text-ink-soft">
        收录资料{" "}
        <span className="font-medium text-accent">{resourceCount}</span> 份
      </p>
    </article>
  );
}
