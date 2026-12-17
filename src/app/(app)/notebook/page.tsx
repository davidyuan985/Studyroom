import { redirect } from "next/navigation";
import { StudioWorkbench } from "@/components/studio/studio-workbench";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Notebook Studio 学习工作台 · 书房社区",
};

export default async function NotebookPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const params = await searchParams;
  const initialResourceId =
    typeof params.resourceId === "string" ? params.resourceId : undefined;
  const initialType = typeof params.type === "string" ? params.type : undefined;

  const rows = await prisma.resource.findMany({
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take: 48,
    select: {
      id: true,
      title: true,
      format: true,
      materialType: true,
      extractedText: true,
    },
  });

  const initialResources = rows.map((row) => ({
    id: row.id,
    title: row.title,
    format: row.format,
    materialType: row.materialType,
    hasText: row.extractedText.replace(/\s+/g, "").length >= 20,
  }));

  return (
    <StudioWorkbench
      initialResources={initialResources}
      initialResourceId={initialResourceId}
      initialType={initialType}
    />
  );
}
