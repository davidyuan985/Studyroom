import { redirect } from "next/navigation";
import { CourseCenter } from "@/components/library/course-center";
import { getCurrentUser } from "@/lib/auth";
import { listCourses, listSubjects } from "@/lib/library/queries";

export const metadata = {
  title: "课程中心 · 书房社区",
};

export default async function CoursesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const rawSubjectId =
    typeof params.subjectId === "string" ? params.subjectId : "";
  const followedSubjects = rawSubjectId === "followed";
  const subjectId =
    rawSubjectId && !followedSubjects ? rawSubjectId : undefined;
  const followedOnly = params.followed === "1";
  const q =
    typeof params.q === "string" && params.q.trim()
      ? params.q.trim().slice(0, 80)
      : undefined;

  const [subjects, courses] = await Promise.all([
    listSubjects(user.id),
    listCourses(user.id, { subjectId, followed: followedOnly, q }),
  ]);

  return (
    <CourseCenter
      initialSubjects={subjects}
      initialCourses={courses}
      initialFilters={{
        subjectFilter: followedSubjects ? "__followed__" : (subjectId ?? ""),
        followedOnly,
        q: q ?? "",
      }}
    />
  );
}
