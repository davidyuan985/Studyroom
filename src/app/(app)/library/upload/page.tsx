import { redirect } from "next/navigation";
import { UploadForm } from "@/components/library/upload-form";
import { getCurrentUser } from "@/lib/auth";
import { isMaterialType } from "@/lib/library/labels";
import { listCourses, listSubjects } from "@/lib/library/queries";

export const metadata = {
  title: "上传资料 · 书房社区",
};

export default async function UploadResourcePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const rawCourseId = typeof params.courseId === "string" ? params.courseId : "";
  const rawMaterialType =
    typeof params.materialType === "string" ? params.materialType : "";

  const [subjects, courses] = await Promise.all([
    listSubjects(user.id),
    listCourses(user.id, {}),
  ]);

  const matchedCourse = rawCourseId
    ? courses.find((course) => course.id === rawCourseId)
    : undefined;

  return (
    <UploadForm
      initialSubjects={subjects}
      initialCourses={courses}
      preset={{
        subjectId: matchedCourse?.subject?.id ?? "",
        courseId: matchedCourse?.id ?? "",
        materialType: isMaterialType(rawMaterialType)
          ? rawMaterialType
          : undefined,
      }}
    />
  );
}
