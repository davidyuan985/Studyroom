import type {
  AiGeneratableType,
  StudioContent,
  StudioProgress,
  StudioType,
} from "@/lib/ai/schemas";

export type StudioArtifactDto = {
  id: string;
  userId: string;
  courseId: string | null;
  resourceId: string | null;
  type: StudioType;
  title: string;
  content: StudioContent | null;
  progress: StudioProgress;
  createdAt: string;
  updatedAt: string;
};

export type StudioResourceOption = {
  id: string;
  title: string;
  format: string;
  materialType: string;
  hasText: boolean;
};

export type StudioTabType = AiGeneratableType;
