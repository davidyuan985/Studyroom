import { redirect } from "next/navigation";
import { LibraryBrowser } from "@/components/library/library-browser";
import { getCurrentUser } from "@/lib/auth";
import {
  listCourses,
  listResources,
  listSubjects,
  parseResourceFilters,
} from "@/lib/library/queries";

export const metadata = {
  title: "资料库 · 书房社区",
};

export default async function LibraryPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const resolved = await searchParams;
  const filters = parseResourceFilters(resolved);
  const [initialData, subjects, courses] = await Promise.all([
    listResources(filters, user.id),
    listSubjects(user.id),
    listCourses(user.id, {}),
  ]);

  return (
    <LibraryBrowser
      initialData={initialData}
      initialFilters={filters}
      subjects={subjects}
      courses={courses}
    />
  );
}
