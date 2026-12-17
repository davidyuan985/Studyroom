import type {
  AnswerStatus,
  MaterialType,
  Prisma,
  ResourceCategory,
  ResourceFormat,
} from "@/generated/prisma/client";
import { parseTags } from "@/lib/format";
import { prisma } from "@/lib/prisma";
import { DEFAULT_PAGE_SIZE, MAX_PAGE_SIZE } from "./constants";
import {
  MATERIAL_TYPES,
  MATERIAL_TYPE_LABELS,
  ANSWER_STATUSES,
  RESOURCE_FORMATS,
  parseEnumList,
} from "./labels";

const RESOURCE_CATEGORIES: readonly ResourceCategory[] = [
  "COURSE_MATERIAL",
  "BOOK_ARTICLE",
  "GENERAL",
];

function isResourceCategory(value: unknown): value is ResourceCategory {
  return (
    typeof value === "string" &&
    (RESOURCE_CATEGORIES as readonly string[]).includes(value)
  );
}

export type SearchParamsInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>;

function getParam(
  input: SearchParamsInput | undefined,
  key: string,
): string | undefined {
  if (!input) return undefined;
  if (input instanceof URLSearchParams) {
    return input.get(key) ?? undefined;
  }
  const value = input[key];
  if (Array.isArray(value)) return value[0];
  return value;
}

export type ResourceFilterValues = {
  category?: ResourceCategory;
  q?: string;
  semester?: string;
  materialType: MaterialType[];
  answerStatus: AnswerStatus[];
  format: ResourceFormat[];
  subjectId?: string;
  courseId?: string;
  favorite: boolean;
  page: number;
  pageSize: number;
};

export function parseResourceFilters(
  searchParams: SearchParamsInput | undefined,
): ResourceFilterValues {
  const rawCategory = getParam(searchParams, "category")?.trim();
  const rawSemester = getParam(searchParams, "semester")?.trim();
  const rawSubjectId = getParam(searchParams, "subjectId")?.trim();
  const rawCourseId = getParam(searchParams, "courseId")?.trim();
  const rawPage = Number.parseInt(getParam(searchParams, "page") ?? "", 10);
  const rawPageSize = Number.parseInt(getParam(searchParams, "pageSize") ?? "", 10);

  const page = Number.isFinite(rawPage) && rawPage >= 1 ? rawPage : 1;
  const pageSize = Number.isFinite(rawPageSize)
    ? Math.min(MAX_PAGE_SIZE, Math.max(1, rawPageSize))
    : DEFAULT_PAGE_SIZE;

  return {
    category: isResourceCategory(rawCategory) ? rawCategory : undefined,
    q: getParam(searchParams, "q")?.trim().slice(0, 80) || undefined,
    semester: rawSemester && rawSemester.length <= 30 ? rawSemester : undefined,
    materialType: parseEnumList(
      getParam(searchParams, "materialType"),
      MATERIAL_TYPES,
    ),
    answerStatus: parseEnumList(
      getParam(searchParams, "answerStatus"),
      ANSWER_STATUSES,
    ),
    format: parseEnumList(getParam(searchParams, "format"), RESOURCE_FORMATS),
    subjectId: rawSubjectId || undefined,
    courseId: rawCourseId || undefined,
    favorite: getParam(searchParams, "favorite") === "1",
    page,
    pageSize,
  };
}

export type ResourceListItem = {
  id: string;
  title: string;
  description: string | null;
  category: ResourceCategory;
  format: ResourceFormat;
  materialType: MaterialType;
  answerStatus: AnswerStatus;
  tags: string[];
  semester: string | null;
  fileName: string | null;
  fileSize: number | null;
  mimeType: string | null;
  pageCount: number | null;
  createdAt: string;
  uploader: { displayName: string; username: string };
  subject: { id: string; name: string } | null;
  course: { id: string; title: string } | null;
  isFavorite: boolean;
  favoriteCount: number;
  hasFile: boolean;
  hasText: boolean;
};

export type ResourceFacets = {
  categoryCounts: Record<ResourceCategory, number>;
  semesters: string[];
};

export type ResourceListResult = {
  items: ResourceListItem[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
  facets: ResourceFacets;
};

const RESOURCE_LIST_INCLUDE = {
  user: { select: { displayName: true, username: true } },
  subject: { select: { id: true, name: true } },
  course: { select: { id: true, title: true } },
  favorites: { select: { id: true } },
  _count: { select: { favorites: true, assets: true } },
} satisfies Prisma.ResourceInclude;

type ResourceListRow = Prisma.ResourceGetPayload<{
  include: typeof RESOURCE_LIST_INCLUDE;
}>;

function toListItem(row: ResourceListRow): ResourceListItem {
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    format: row.format,
    materialType: row.materialType,
    answerStatus: row.answerStatus,
    tags: parseTags(row.tags),
    semester: row.semester,
    fileName: row.fileName,
    fileSize: row.fileSize,
    mimeType: row.mimeType,
    pageCount: row.pageCount,
    createdAt: row.createdAt.toISOString(),
    uploader: {
      displayName: row.user.displayName,
      username: row.user.username,
    },
    subject: row.subject,
    course: row.course,
    isFavorite: row.favorites.length > 0,
    favoriteCount: row._count.favorites,
    hasFile: row._count.assets > 0,
    hasText: row.extractedText.replace(/\s+/g, "").length >= 20,
  };
}

function buildResourceWhere(
  filters: ResourceFilterValues,
  userId: string,
  options: { includeCategory?: boolean; includeSemester?: boolean } = {},
): Prisma.ResourceWhereInput {
  const { includeCategory = true, includeSemester = true } = options;
  const and: Prisma.ResourceWhereInput[] = [];

  if (includeCategory && filters.category) {
    and.push({ category: filters.category });
  }
  if (includeSemester && filters.semester) {
    and.push({ semester: filters.semester });
  }
  if (filters.materialType.length > 0) {
    and.push({ materialType: { in: filters.materialType } });
  }
  if (filters.answerStatus.length > 0) {
    and.push({ answerStatus: { in: filters.answerStatus } });
  }
  if (filters.format.length > 0) {
    and.push({ format: { in: filters.format } });
  }
  if (filters.subjectId) {
    and.push({ subjectId: filters.subjectId });
  }
  if (filters.courseId) {
    and.push({ courseId: filters.courseId });
  }
  if (filters.favorite) {
    and.push({ favorites: { some: { userId } } });
  }
  if (filters.q) {
    const q = filters.q;
    and.push({
      OR: [
        { title: { contains: q } },
        { description: { contains: q } },
        { tags: { contains: q } },
        { fileName: { contains: q } },
        {
          subject: {
            is: {
              OR: [{ name: { contains: q } }, { aliases: { contains: q } }],
            },
          },
        },
        { course: { is: { title: { contains: q } } } },
      ],
    });
  }

  return and.length > 0 ? { AND: and } : {};
}

export async function listResources(
  filters: ResourceFilterValues,
  userId: string,
): Promise<ResourceListResult> {
  const where = buildResourceWhere(filters, userId);
  const categoryWhere = buildResourceWhere(filters, userId, {
    includeCategory: false,
  });
  const semesterWhere = buildResourceWhere(filters, userId, {
    includeSemester: false,
  });

  const [total, rows, categoryGroups, semesterRows] = await Promise.all([
    prisma.resource.count({ where }),
    prisma.resource.findMany({
      where,
      orderBy: [{ createdAt: "desc" }, { id: "desc" }],
      skip: (filters.page - 1) * filters.pageSize,
      take: filters.pageSize,
      include: {
        ...RESOURCE_LIST_INCLUDE,
        favorites: { where: { userId }, select: { id: true } },
      },
    }),
    prisma.resource.groupBy({
      by: ["category"],
      where: categoryWhere,
      _count: { _all: true },
    }),
    prisma.resource.findMany({
      where: semesterWhere,
      select: { semester: true },
      distinct: ["semester"],
      orderBy: { semester: "asc" },
    }),
  ]);

  const categoryCounts: Record<ResourceCategory, number> = {
    COURSE_MATERIAL: 0,
    BOOK_ARTICLE: 0,
    GENERAL: 0,
  };
  for (const group of categoryGroups) {
    categoryCounts[group.category] = group._count._all;
  }

  const semesters = semesterRows
    .map((row) => row.semester)
    .filter((value): value is string => Boolean(value && value.trim()));

  return {
    items: rows.map(toListItem),
    total,
    page: filters.page,
    pageSize: filters.pageSize,
    totalPages: Math.max(1, Math.ceil(total / filters.pageSize)),
    facets: { categoryCounts, semesters },
  };
}

export type ResourceAssetDto = {
  id: string;
  kind: "DOCUMENT" | "IMAGE";
  fileName: string;
  fileSize: number;
  mimeType: string;
  sortOrder: number;
};

export type ResourceProgressDto = {
  currentPage: number | null;
  progressPercent: number;
  lastReadAt: string | null;
};

export type ResourceDetail = {
  id: string;
  title: string;
  description: string | null;
  category: ResourceCategory;
  format: ResourceFormat;
  materialType: MaterialType;
  answerStatus: AnswerStatus;
  tags: string[];
  semester: string | null;
  fileName: string | null;
  fileSize: number | null;
  mimeType: string | null;
  pageCount: number | null;
  extractedText: string;
  createdAt: string;
  uploader: { displayName: string; username: string };
  subject: { id: string; name: string } | null;
  course: { id: string; title: string } | null;
  assets: ResourceAssetDto[];
  isFavorite: boolean;
  favoriteCount: number;
  canDelete: boolean;
  progress: ResourceProgressDto | null;
};

export async function getResourceDetail(
  id: string,
  userId: string,
): Promise<ResourceDetail | null> {
  const resource = await prisma.resource.findUnique({
    where: { id },
    include: {
      user: { select: { displayName: true, username: true } },
      subject: { select: { id: true, name: true } },
      course: { select: { id: true, title: true } },
      assets: { orderBy: { sortOrder: "asc" } },
      favorites: { where: { userId }, select: { id: true } },
      progress: { where: { userId }, take: 1 },
      _count: { select: { favorites: true } },
    },
  });

  if (!resource) return null;

  const progress = resource.progress[0];

  return {
    id: resource.id,
    title: resource.title,
    description: resource.description,
    category: resource.category,
    format: resource.format,
    materialType: resource.materialType,
    answerStatus: resource.answerStatus,
    tags: parseTags(resource.tags),
    semester: resource.semester,
    fileName: resource.fileName,
    fileSize: resource.fileSize,
    mimeType: resource.mimeType,
    pageCount: resource.pageCount,
    extractedText: resource.extractedText,
    createdAt: resource.createdAt.toISOString(),
    uploader: {
      displayName: resource.user.displayName,
      username: resource.user.username,
    },
    subject: resource.subject,
    course: resource.course,
    assets: resource.assets.map((asset) => ({
      id: asset.id,
      kind: asset.kind,
      fileName: asset.fileName,
      fileSize: asset.fileSize,
      mimeType: asset.mimeType,
      sortOrder: asset.sortOrder,
    })),
    isFavorite: resource.favorites.length > 0,
    favoriteCount: resource._count.favorites,
    canDelete: resource.userId === userId,
    progress: progress
      ? {
          currentPage: progress.currentPage,
          progressPercent: progress.progressPercent,
          lastReadAt: progress.lastReadAt.toISOString(),
        }
      : null,
  };
}

export type SubjectDto = {
  id: string;
  name: string;
  aliases: string[];
  description: string | null;
  courseCount: number;
  followerCount: number;
  isFollowed: boolean;
  createdAt: string;
};

export async function listSubjects(userId: string): Promise<SubjectDto[]> {
  const rows = await prisma.subject.findMany({
    include: {
      _count: { select: { courses: true, followers: true } },
      followers: { where: { userId }, select: { id: true } },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    name: row.name,
    aliases: parseTags(row.aliases),
    description: row.description,
    courseCount: row._count.courses,
    followerCount: row._count.followers,
    isFollowed: row.followers.length > 0,
    createdAt: row.createdAt.toISOString(),
  }));
}

export type CourseDto = {
  id: string;
  title: string;
  code: string | null;
  description: string | null;
  color: string;
  icon: string | null;
  semester: string | null;
  subject: { id: string; name: string } | null;
  resourceCount: number;
  followerCount: number;
  isFollowed: boolean;
  createdAt: string;
};

export type CourseListFilters = {
  subjectId?: string;
  followed?: boolean;
  q?: string;
};

export async function listCourses(
  userId: string,
  filters: CourseListFilters = {},
): Promise<CourseDto[]> {
  const where: Prisma.CourseWhereInput = {};
  if (filters.subjectId) where.subjectId = filters.subjectId;
  if (filters.followed) where.followers = { some: { userId } };
  if (filters.q) where.title = { contains: filters.q };

  const rows = await prisma.course.findMany({
    where,
    include: {
      subject: { select: { id: true, name: true } },
      _count: { select: { resources: true, followers: true } },
      followers: { where: { userId }, select: { id: true } },
    },
    orderBy: [{ createdAt: "asc" }, { id: "asc" }],
  });

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    code: row.code,
    description: row.description,
    color: row.color,
    icon: row.icon,
    semester: row.semester,
    subject: row.subject,
    resourceCount: row._count.resources,
    followerCount: row._count.followers,
    isFollowed: row.followers.length > 0,
    createdAt: row.createdAt.toISOString(),
  }));
}

export type PackageGroup = {
  type: MaterialType;
  label: string;
  resources: ResourceListItem[];
};

export type MissingType = {
  type: MaterialType;
  label: string;
};

export type CourseHomeData = {
  course: {
    id: string;
    title: string;
    code: string | null;
    description: string | null;
    color: string;
    icon: string | null;
    semester: string | null;
    createdAt: string;
    uploader: { displayName: string; username: string };
    subject: { id: string; name: string } | null;
    resourceCount: number;
    followerCount: number;
    isFollowed: boolean;
  };
  resources: ResourceListItem[];
  packageGroups: PackageGroup[];
  missingTypes: MissingType[];
};

export async function getCourseHome(
  courseId: string,
  userId: string,
): Promise<CourseHomeData | null> {
  const course = await prisma.course.findUnique({
    where: { id: courseId },
    include: {
      user: { select: { displayName: true, username: true } },
      subject: { select: { id: true, name: true } },
      followers: { where: { userId }, select: { id: true } },
      _count: { select: { followers: true, resources: true } },
    },
  });

  if (!course) return null;

  const rows = await prisma.resource.findMany({
    where: { courseId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    include: {
      ...RESOURCE_LIST_INCLUDE,
      favorites: { where: { userId }, select: { id: true } },
    },
  });

  const resources = rows.map(toListItem);

  const packageGroups: PackageGroup[] = MATERIAL_TYPES.map((type) => ({
    type,
    label: MATERIAL_TYPE_LABELS[type],
    resources: resources.filter((item) => item.materialType === type),
  }));

  const missingTypes: MissingType[] = packageGroups
    .filter((group) => group.resources.length === 0)
    .map((group) => ({ type: group.type, label: group.label }));

  return {
    course: {
      id: course.id,
      title: course.title,
      code: course.code,
      description: course.description,
      color: course.color,
      icon: course.icon,
      semester: course.semester,
      createdAt: course.createdAt.toISOString(),
      uploader: {
        displayName: course.user.displayName,
        username: course.user.username,
      },
      subject: course.subject,
      resourceCount: course._count.resources,
      followerCount: course._count.followers,
      isFollowed: course.followers.length > 0,
    },
    resources,
    packageGroups,
    missingTypes,
  };
}
