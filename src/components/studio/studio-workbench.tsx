"use client";

import {
  ArrowLeft,
  BookOpen,
  History,
  Layers,
  ListChecks,
  Loader2,
  Network,
  NotebookPen,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState, type ComponentType } from "react";
import {
  MATERIAL_TYPE_LABELS,
  RESOURCE_FORMAT_LABELS,
} from "@/lib/library/labels";
import { EmptyState } from "@/components/ui/empty-state";
import type {
  Flashcard,
  FlashcardProgress,
  MindmapContent,
  QuizProgress,
  QuizQuestion,
  QuizResponse,
  StudioProgress,
  TimelineEvent,
} from "@/lib/ai/schemas";
import { FlashcardsView } from "./flashcards-view";
import { MindmapView } from "./mindmap-view";
import { NoteEditor } from "./note-editor";
import { QuizView } from "./quiz-view";
import { TimelineView } from "./timeline-view";
import type {
  StudioArtifactDto,
  StudioResourceOption,
  StudioTabType,
} from "./types";

type TabMeta = {
  type: StudioTabType;
  label: string;
  description: string;
  Icon: ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" | "false" }>;
};

const TABS: TabMeta[] = [
  {
    type: "FLASHCARDS",
    label: "抽认卡",
    description: "从资料中提炼核心问答，翻转卡片对照答案，并标记掌握情况。",
    Icon: Layers,
  },
  {
    type: "QUIZ",
    label: "随堂测验",
    description: "生成单选题与简答题，提交后即时批改，并给出参考答案与解析。",
    Icon: ListChecks,
  },
  {
    type: "MINDMAP",
    label: "思维导图",
    description: "把资料知识点整理为树状思维导图，支持缩放查看整体结构。",
    Icon: Network,
  },
  {
    type: "TIMELINE",
    label: "时间线",
    description: "按章节或发展脉络梳理关键节点，快速回顾资料脉络。",
    Icon: History,
  },
];

const TAB_LABEL_MAP: Record<StudioTabType, string> = {
  FLASHCARDS: "抽认卡",
  QUIZ: "随堂测验",
  MINDMAP: "思维导图",
  TIMELINE: "时间线",
};

const FALLBACK_RESOURCE_IDS = new Set(TABS.map((tab) => tab.type));

function isTabType(value: unknown): value is StudioTabType {
  return typeof value === "string" && FALLBACK_RESOURCE_IDS.has(value as StudioTabType);
}

function toResourceOption(item: {
  id: string;
  title: string;
  format: string;
  materialType: string;
  hasText?: boolean;
  extractedText?: string;
}): StudioResourceOption {
  const hasText =
    typeof item.hasText === "boolean"
      ? item.hasText
      : typeof item.extractedText === "string"
        ? item.extractedText.replace(/\s+/g, "").length >= 20
        : true;
  return {
    id: item.id,
    title: item.title,
    format: item.format,
    materialType: item.materialType,
    hasText,
  };
}

export function StudioWorkbench({
  initialResources,
  initialResourceId,
  initialType,
}: {
  initialResources: StudioResourceOption[];
  initialResourceId?: string;
  initialType?: string;
}) {
  const [browseOptions, setBrowseOptions] = useState<StudioResourceOption[]>(initialResources);
  const [selectedResource, setSelectedResource] = useState<StudioResourceOption | null>(() => {
    if (initialResourceId) {
      const matched = initialResources.find((item) => item.id === initialResourceId);
      if (matched) return matched;
    }
    return initialResources.find((item) => item.hasText) ?? initialResources[0] ?? null;
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const [activeType, setActiveType] = useState<StudioTabType>(() =>
    isTabType(initialType) ? initialType : "FLASHCARDS",
  );
  const [artifacts, setArtifacts] = useState<StudioArtifactDto[]>([]);
  const [loadingArtifacts, setLoadingArtifacts] = useState(Boolean(selectedResource));
  const [busyType, setBusyType] = useState<StudioTabType | "ALL" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [lastNotice, setLastNotice] = useState<{
    mode: "online" | "offline";
    notice?: string;
  } | null>(null);
  const [aiMode, setAiMode] = useState<"online" | "offline" | null>(null);
  const [mobileNoteOpen, setMobileNoteOpen] = useState(false);

  function upsertArtifact(next: StudioArtifactDto) {
    setArtifacts((previous) => {
      const index = previous.findIndex((item) => item.id === next.id);
      if (index >= 0) {
        const copy = [...previous];
        copy[index] = next;
        return copy;
      }
      return [next, ...previous];
    });
  }

  async function ensureNoteForResource(resourceId: string): Promise<StudioArtifactDto> {
    const response = await fetch("/api/studio/artifacts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ resourceId, type: "NOTES" }),
    });
    const data = (await response.json().catch(() => null)) as
      | { artifact?: StudioArtifactDto; error?: unknown }
      | null;
    if (!response.ok || !data?.artifact) {
      const message =
        data && typeof data.error === "string" ? data.error : "学习笔记初始化失败";
      throw new Error(message);
    }
    return data.artifact;
  }

  // 获取 AI 生成模式，用于顶部徽章提示
  useEffect(() => {
    let cancelled = false;
    fetch("/api/ai/config", { cache: "no-store" })
      .then(async (response) => (response.ok ? response.json() : null))
      .then((data: { mode?: unknown } | null) => {
        if (cancelled) return;
        if (data?.mode === "online" || data?.mode === "offline") setAiMode(data.mode);
      })
      .catch(() => {
        // 配置读取失败时保持未知，不影响生成流程
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // 若 URL 指定的资料不在初始分页中，单独拉取该资料信息
  useEffect(() => {
    if (!initialResourceId) return;
    if (initialResources.some((item) => item.id === initialResourceId)) return;
    let cancelled = false;
    fetch(`/api/resources/${encodeURIComponent(initialResourceId)}`)
      .then(async (response) => (response.ok ? response.json() : null))
      .then((data: Record<string, unknown> | null) => {
        if (cancelled || !data || typeof data.id !== "string") return;
        const option = toResourceOption({
          id: data.id,
          title: String(data.title ?? "未命名资料"),
          format: String(data.format ?? "TXT"),
          materialType: String(data.materialType ?? "OTHER"),
          extractedText: typeof data.extractedText === "string" ? data.extractedText : "",
        });
        setSelectedResource(option);
        setBrowseOptions((previous) =>
          previous.some((item) => item.id === option.id) ? previous : [option, ...previous],
        );
      })
      .catch(() => {
        // 忽略，保留默认选择
      });
    return () => {
      cancelled = true;
    };
  }, [initialResourceId, initialResources]);

  // 资料搜索
  useEffect(() => {
    const query = searchQuery.trim();
    let cancelled = false;
    const timer = setTimeout(async () => {
      if (cancelled) return;
      if (!query) {
        setBrowseOptions(initialResources);
        setSearching(false);
        return;
      }
      setSearching(true);
      try {
        const response = await fetch(
          `/api/resources?q=${encodeURIComponent(query)}&pageSize=24`,
        );
        const data = (await response.json().catch(() => null)) as
          | { items?: Array<Record<string, unknown>> }
          | null;
        if (cancelled) return;
        if (response.ok && Array.isArray(data?.items)) {
          setBrowseOptions(
            data.items
              .filter((item) => typeof item.id === "string")
              .map((item) =>
                toResourceOption({
                  id: item.id as string,
                  title: String(item.title ?? "未命名资料"),
                  format: String(item.format ?? "TXT"),
                  materialType: String(item.materialType ?? "OTHER"),
                  hasText: Boolean(item.hasText),
                }),
              ),
          );
        }
      } catch {
        // 搜索失败保留原有选项
      } finally {
        if (!cancelled) setSearching(false);
      }
    }, query ? 300 : 0);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, initialResources]);

  // 切换资料：加载对应产物并准备空白笔记
  useEffect(() => {
    const resourceId = selectedResource?.id;
    if (!resourceId) return;
    let cancelled = false;

    (async () => {
      setLoadingArtifacts(true);
      setError(null);
      setLastNotice(null);
      setMobileNoteOpen(false);
      try {
        const response = await fetch(
          `/api/studio/artifacts?resourceId=${encodeURIComponent(resourceId)}`,
        );
        const data = (await response.json().catch(() => null)) as
          | { artifacts?: StudioArtifactDto[]; error?: unknown }
          | null;
        if (!response.ok) {
          const message =
            data && typeof data.error === "string" ? data.error : "加载学习产物失败";
          throw new Error(message);
        }
        if (cancelled) return;
        let list = Array.isArray(data?.artifacts) ? data.artifacts : [];
        setArtifacts(list);
        if (!list.some((item) => item.type === "NOTES")) {
          try {
            const note = await ensureNoteForResource(resourceId);
            if (cancelled) return;
            upsertArtifact(note);
            list = [note, ...list];
          } catch (noteError) {
            if (!cancelled) {
              setError(
                noteError instanceof Error ? noteError.message : "学习笔记初始化失败",
              );
            }
          }
        }
      } catch (loadError) {
        if (!cancelled) {
          setArtifacts([]);
          setError(loadError instanceof Error ? loadError.message : "加载学习产物失败");
        }
      } finally {
        if (!cancelled) setLoadingArtifacts(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [selectedResource?.id]);

  // URL 同步当前资料与产物类型
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (selectedResource?.id) params.set("resourceId", selectedResource.id);
    else params.delete("resourceId");
    params.set("type", activeType);
    const query = params.toString();
    const next = `${window.location.pathname}${query ? `?${query}` : ""}`;
    if (`${window.location.pathname}${window.location.search}` !== next) {
      window.history.replaceState(null, "", next);
    }
  }, [selectedResource?.id, activeType]);

  const selectedArtifact = artifacts.find((item) => item.type === activeType) ?? null;
  const noteArtifact = artifacts.find((item) => item.type === "NOTES") ?? null;
  const activeTabMeta = TABS.find((tab) => tab.type === activeType) ?? TABS[0];
  const displayMode = lastNotice?.mode ?? aiMode;

  const combinedOptions: StudioResourceOption[] = [];
  const seen = new Set<string>();
  if (selectedResource) {
    combinedOptions.push(selectedResource);
    seen.add(selectedResource.id);
  }
  for (const option of browseOptions) {
    if (seen.has(option.id)) continue;
    seen.add(option.id);
    combinedOptions.push(option);
  }

  async function generateOne(type: StudioTabType) {
    if (!selectedResource || busyType || loadingArtifacts) return;
    if (!selectedResource.hasText) {
      setError("该资料正文内容不足，暂无法生成学习产物");
      return;
    }
    setBusyType(type);
    setError(null);
    setLastNotice(null);
    try {
      const response = await fetch("/api/studio/artifacts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId: selectedResource.id, type }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            artifact?: StudioArtifactDto;
            mode?: unknown;
            notice?: unknown;
            error?: unknown;
          }
        | null;
      if (!response.ok) {
        const message =
          data && typeof data.error === "string" ? data.error : "生成失败，请稍后重试";
        throw new Error(message);
      }
      if (data?.artifact) upsertArtifact(data.artifact);
      if (data?.mode === "online" || data?.mode === "offline") {
        setLastNotice({
          mode: data.mode,
          notice: typeof data.notice === "string" ? data.notice : undefined,
        });
      }
      setActiveType(type);
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : "生成失败，请稍后重试");
    } finally {
      setBusyType(null);
    }
  }

  async function generateAll() {
    if (!selectedResource || busyType || loadingArtifacts) return;
    if (!selectedResource.hasText) {
      setError("该资料正文内容不足，暂无法生成学习产物");
      return;
    }
    setBusyType("ALL");
    setError(null);
    setLastNotice(null);
    try {
      const response = await fetch("/api/studio/artifacts/batch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ resourceId: selectedResource.id }),
      });
      const data = (await response.json().catch(() => null)) as
        | {
            results?: Array<{
              type?: string;
              ok?: boolean;
              artifact?: StudioArtifactDto;
              mode?: unknown;
              notice?: unknown;
            }>;
            error?: unknown;
          }
        | null;
      if (!response.ok) {
        const message =
          data && typeof data.error === "string" ? data.error : "生成失败，请稍后重试";
        throw new Error(message);
      }
      const results = Array.isArray(data?.results) ? data.results : [];
      const failures: string[] = [];
      let hasOffline = false;
      let hasOnline = false;
      let offlineNotice: string | undefined;

      for (const item of results) {
        if (item.ok && item.artifact) {
          upsertArtifact(item.artifact);
          if (item.mode === "offline") {
            hasOffline = true;
            if (!offlineNotice && typeof item.notice === "string") {
              offlineNotice = item.notice;
            }
          } else if (item.mode === "online") {
            hasOnline = true;
          }
        } else if (typeof item.type === "string") {
          failures.push(
            TAB_LABEL_MAP[item.type as StudioTabType] ?? item.type,
          );
        }
      }
      if (results.length > 0) {
        const mode = hasOffline || !hasOnline ? "offline" : "online";
        setLastNotice({
          mode,
          notice:
            offlineNotice ??
            (failures.length > 0 ? "部分产物生成失败，已生成其余内容。" : undefined),
        });
      }
      if (failures.length > 0) {
        setError(`部分产物生成失败：${failures.join("、")}`);
      }
    } catch (generateError) {
      setError(generateError instanceof Error ? generateError.message : "生成失败，请稍后重试");
    } finally {
      setBusyType(null);
    }
  }

  async function updateArtifactProgress(
    artifact: StudioArtifactDto,
    progress: StudioProgress,
  ) {
    const previous = artifact.progress;
    upsertArtifact({ ...artifact, progress });
    try {
      const response = await fetch(`/api/studio/artifacts/${artifact.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ progress }),
      });
      const data = (await response.json().catch(() => null)) as
        | { artifact?: StudioArtifactDto; error?: unknown }
        | null;
      if (!response.ok) {
        const message =
          data && typeof data.error === "string" ? data.error : "保存学习进度失败";
        throw new Error(message);
      }
      if (data?.artifact) upsertArtifact(data.artifact);
    } catch (progressError) {
      upsertArtifact({ ...artifact, progress: previous });
      setError(progressError instanceof Error ? progressError.message : "保存学习进度失败");
    }
  }

  async function handleEnsureNote() {
    if (!selectedResource || busyType) return;
    try {
      const note = await ensureNoteForResource(selectedResource.id);
      upsertArtifact(note);
      setError(null);
    } catch (noteError) {
      setError(noteError instanceof Error ? noteError.message : "学习笔记初始化失败");
    }
  }

  function renderBrokenArtifact() {
    return (
      <div className="rounded-xl border border-danger/20 bg-danger/5 px-4 py-10 text-center">
        <p className="text-sm font-medium text-ink">产物数据异常或已损坏</p>
        <p className="mt-1 text-xs text-ink-soft">请重新生成该学习产物。</p>
        <button
          type="button"
          onClick={() => void generateOne(activeType)}
          disabled={busyType !== null || !selectedResource?.hasText}
          className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-accent px-3.5 py-2 text-xs font-medium text-white transition hover:bg-accent-deep disabled:opacity-50"
        >
          <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
          重新生成
        </button>
      </div>
    );
  }

  function renderArtifactContent() {
    if (!selectedResource) return null;
    if (!selectedResource.hasText) {
      return (
        <div className="rounded-xl border border-line bg-paper/40 px-4 py-10 text-center">
          <p className="text-sm font-medium text-ink">该资料暂无可用于生成学习产物的正文内容</p>
          <p className="mt-1.5 text-xs leading-relaxed text-ink-soft">
            图片资料暂不做 OCR；可先上传包含文字的文档，或直接使用右侧（移动端顶部按钮）的学习笔记功能。
          </p>
        </div>
      );
    }
    if (loadingArtifacts) {
      return (
        <div className="flex flex-col items-center justify-center py-12 text-center">
          <Loader2 className="h-5 w-5 animate-spin text-accent" aria-hidden="true" />
          <p className="mt-2 text-xs text-ink-soft">正在加载已保存的学习产物…</p>
        </div>
      );
    }
    if (!selectedArtifact) {
      const Icon = activeTabMeta.Icon;
      return (
        <div
          className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line bg-paper/40 px-4 py-10 text-center"
          data-studio-empty={activeType}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-2xl bg-paper-deep text-accent">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </span>
          <h3 className="mt-3 font-serif text-base font-semibold text-ink">
            尚未生成{activeTabMeta.label}
          </h3>
          <p className="mt-1.5 max-w-sm text-xs leading-relaxed text-ink-soft">
            {activeTabMeta.description}
          </p>
          <button
            type="button"
            onClick={() => void generateOne(activeType)}
            disabled={busyType !== null}
            data-studio-generate={activeType}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-50"
          >
            {busyType === activeType ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                生成中…
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                生成{activeTabMeta.label}
              </>
            )}
          </button>
          <p className="mt-3 text-[11px] text-ink-soft">
            生成结果会自动保存，下次打开可直接查看。
          </p>
        </div>
      );
    }

    const content = selectedArtifact.content;
    if (content === null) return renderBrokenArtifact();

    if (activeType === "FLASHCARDS") {
      if (!Array.isArray(content)) return renderBrokenArtifact();
      const mastered = (selectedArtifact.progress as FlashcardProgress).mastered ?? [];
      return (
        <FlashcardsView
          cards={content as Flashcard[]}
          mastered={mastered}
          onToggleMastered={(cardId) => {
            const nextMastered = mastered.includes(cardId)
              ? mastered.filter((id) => id !== cardId)
              : [...mastered, cardId];
            void updateArtifactProgress(selectedArtifact, { mastered: nextMastered });
          }}
        />
      );
    }
    if (activeType === "QUIZ") {
      if (!Array.isArray(content)) return renderBrokenArtifact();
      const responses = (selectedArtifact.progress as QuizProgress).responses ?? {};
      return (
        <QuizView
          questions={content as QuizQuestion[]}
          responses={responses}
          onSaveResponses={(nextResponses: Record<string, QuizResponse>) => {
            void updateArtifactProgress(selectedArtifact, { responses: nextResponses });
          }}
        />
      );
    }
    if (activeType === "MINDMAP") {
      if (Array.isArray(content) || !("children" in content)) return renderBrokenArtifact();
      return <MindmapView content={content as MindmapContent} />;
    }
    if (!Array.isArray(content)) return renderBrokenArtifact();
    return <TimelineView events={content as TimelineEvent[]} />;
  }

  return (
    <div className="mx-auto w-full max-w-7xl space-y-5 px-4 py-8 pb-24 sm:px-6 sm:py-10 lg:pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/20 px-3 py-1 text-xs font-medium text-accent-deep">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            Notebook Studio
          </span>
          <h1 className="mt-2 font-serif text-2xl font-semibold text-ink sm:text-3xl">
            Notebook Studio 学习工作台
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-ink-soft">
            基于选中资料的正文，一键生成并持久化保存抽认卡、随堂测验、思维导图与时间线，并在旁边随时记录个人学习笔记。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
              displayMode === "online"
                ? "bg-sage/15 text-[#4f6f5e]"
                : displayMode === "offline"
                  ? "bg-gold/25 text-[#7a5c22]"
                  : "bg-paper-deep text-ink-soft"
            }`}
            data-studio-mode={displayMode ?? "unknown"}
          >
            {displayMode === "online"
              ? "在线模型生成"
              : displayMode === "offline"
                ? "本地离线生成"
                : "检测生成模式中"}
          </span>
          <Link
            href="/library"
            className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3.5 py-2 text-sm text-ink transition hover:border-accent/50 hover:text-accent"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            返回资料库
          </Link>
        </div>
      </div>

      <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="min-w-0 flex-1 space-y-1.5">
            <label
              htmlFor="studio-resource-select"
              className="block text-xs font-medium text-ink-soft"
            >
              选择学习资料
            </label>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative min-w-0 flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft/70"
                  aria-hidden="true"
                />
                <input
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="按标题、科目、文件名搜索资料…"
                  data-studio-resource-search="true"
                  className="w-full rounded-xl border border-line bg-paper/50 py-2.5 pl-9 pr-3 text-sm text-ink placeholder:text-ink-soft/70 focus:border-accent focus:outline-none"
                />
                {searching ? (
                  <Loader2
                    className="absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 animate-spin text-accent"
                    aria-hidden="true"
                  />
                ) : null}
              </div>
              <select
                id="studio-resource-select"
                value={selectedResource?.id ?? ""}
                onChange={(event) => {
                  const next = combinedOptions.find((item) => item.id === event.target.value);
                  if (next) setSelectedResource(next);
                }}
                data-studio-resource-select="true"
                className="min-w-0 flex-1 rounded-xl border border-line bg-paper/50 px-3 py-2.5 text-sm text-ink focus:border-accent focus:outline-none sm:max-w-[340px]"
              >
                {combinedOptions.length === 0 ? (
                  <option value="">暂无可选资料</option>
                ) : null}
                {combinedOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.title}
                    {option.hasText ? "" : "（暂无足够正文）"}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {selectedResource ? (
          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-ink-soft">
            <span className="rounded-full bg-paper-deep px-2 py-0.5 text-[11px] font-medium text-ink-soft">
              {RESOURCE_FORMAT_LABELS[
                selectedResource.format as keyof typeof RESOURCE_FORMAT_LABELS
              ] ?? selectedResource.format}
            </span>
            <span className="rounded-full bg-accent/10 px-2 py-0.5 text-[11px] font-medium text-accent-deep">
              {MATERIAL_TYPE_LABELS[
                selectedResource.materialType as keyof typeof MATERIAL_TYPE_LABELS
              ] ?? selectedResource.materialType}
            </span>
            {!selectedResource.hasText ? (
              <span className="rounded-full bg-gold/25 px-2 py-0.5 text-[11px] font-medium text-[#7a5c22]">
                暂无足够正文
              </span>
            ) : null}
            <span className="min-w-0 flex-1 truncate" title={selectedResource.title}>
              当前资料：{selectedResource.title}
            </span>
            <Link
              href={`/library/${selectedResource.id}`}
              className="inline-flex items-center gap-1 text-xs text-accent underline-offset-4 hover:underline"
            >
              <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
              去阅读
            </Link>
          </div>
        ) : null}
      </section>

      {!selectedResource ? (
        <EmptyState
          icon={BookOpen}
          title="资料库中暂无可选资料"
          description="先上传一份带正文的资料，再回到学习台生成抽认卡、测验与思维导图。"
          className="bg-card shadow-sm"
          action={
            <Link
              href="/library/upload"
              className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-4 py-2 text-sm font-medium text-white transition hover:bg-accent-deep"
            >
              上传资料
            </Link>
          }
        />
      ) : (
        <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start xl:grid-cols-[minmax(0,1fr)_340px]">
          <div className="min-w-0 space-y-4">
            <div className="overflow-hidden rounded-2xl border border-line bg-card shadow-sm">
              <div className="space-y-3 border-b border-line p-3 sm:p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="tablist"
                    aria-label="学习产物类型"
                  >
                    {TABS.map((tab) => {
                      const Icon = tab.Icon;
                      const active = tab.type === activeType;
                      const hasArtifact = artifacts.some((item) => item.type === tab.type);
                      return (
                        <button
                          key={tab.type}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setActiveType(tab.type)}
                          data-studio-tab={tab.type}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-medium transition ${
                            active
                              ? "bg-accent text-white shadow-sm"
                              : "border border-line bg-paper/50 text-ink-soft hover:border-accent/30 hover:bg-card hover:text-ink"
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                          {tab.label}
                          {hasArtifact ? (
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${
                                active ? "bg-white/80" : "bg-sage"
                              }`}
                              aria-hidden="true"
                            />
                          ) : null}
                        </button>
                      );
                    })}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void generateOne(activeType)}
                      disabled={
                        !selectedResource.hasText || busyType !== null || loadingArtifacts
                      }
                      data-studio-generate-current="true"
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3 py-2 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {busyType === activeType ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {selectedArtifact ? "重新生成" : `生成${activeTabMeta.label}`}
                    </button>
                    <button
                      type="button"
                      onClick={() => void generateAll()}
                      disabled={
                        !selectedResource.hasText || busyType !== null || loadingArtifacts
                      }
                      data-studio-generate-all="true"
                      className="inline-flex items-center gap-1.5 rounded-xl bg-accent px-3 py-2 text-xs font-medium text-white shadow-sm transition hover:bg-accent-deep disabled:cursor-not-allowed disabled:opacity-45"
                    >
                      {busyType === "ALL" ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                      ) : (
                        <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {busyType === "ALL" ? "正在生成全部…" : "一键生成全部"}
                    </button>
                    <button
                      type="button"
                      onClick={() => setMobileNoteOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-card px-3 py-2 text-xs font-medium text-ink transition hover:border-accent/40 hover:text-accent lg:hidden"
                      data-studio-open-notes="true"
                    >
                      <NotebookPen className="h-3.5 w-3.5" aria-hidden="true" />
                      学习笔记
                    </button>
                  </div>
                </div>

                {lastNotice ? (
                  <div
                    className={`rounded-xl border px-3 py-2 text-xs leading-relaxed ${
                      lastNotice.mode === "online"
                        ? "border-sage/30 bg-sage/10 text-[#3f5f4e]"
                        : "border-gold/30 bg-gold/15 text-[#7a5c22]"
                    }`}
                    data-studio-notice="true"
                  >
                    {lastNotice.notice ??
                      (lastNotice.mode === "online"
                        ? "已使用在线模型生成并保存学习产物。"
                        : "当前使用本地离线演示生成，结果已保存。")}
                  </div>
                ) : null}

                {error ? (
                  <div
                    className="flex items-start justify-between gap-2 rounded-xl border border-danger/20 bg-danger/10 px-3 py-2 text-xs leading-relaxed text-danger"
                    data-studio-error="true"
                  >
                    <span className="min-w-0">{error}</span>
                    <button
                      type="button"
                      onClick={() => setError(null)}
                      aria-label="关闭错误提示"
                      className="shrink-0 rounded p-0.5 text-danger/80 transition hover:bg-danger/10"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                ) : null}
              </div>

              <div className="p-4 sm:p-5" data-studio-workspace="true">
                {renderArtifactContent()}
              </div>
            </div>
          </div>

          <aside className="hidden lg:sticky lg:top-6 lg:block lg:self-start">
            <div className="h-[560px] max-h-[calc(100vh-6rem)] min-h-[420px]">
              <NoteEditor
                key={noteArtifact?.id ?? "note-pending"}
                artifact={noteArtifact}
                loading={loadingArtifacts}
                onSaved={upsertArtifact}
                onEnsureNote={() => void handleEnsureNote()}
              />
            </div>
          </aside>
        </div>
      )}

      {mobileNoteOpen && selectedResource ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button
            type="button"
            aria-label="关闭学习笔记遮罩"
            onClick={() => setMobileNoteOpen(false)}
            className="absolute inset-0 bg-black/35"
          />
          <div className="absolute inset-x-0 bottom-0 flex h-[82vh] max-h-[660px] flex-col overflow-hidden rounded-t-2xl border-t border-line bg-card shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-2.5">
              <span className="inline-flex items-center gap-1.5 text-sm font-medium text-ink">
                <NotebookPen className="h-4 w-4 text-accent" aria-hidden="true" />
                学习笔记
              </span>
              <button
                type="button"
                onClick={() => setMobileNoteOpen(false)}
                aria-label="关闭学习笔记"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-soft transition hover:bg-paper-deep hover:text-ink"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <div className="min-h-0 flex-1 p-2">
              <NoteEditor
                key={noteArtifact?.id ?? "note-pending"}
                artifact={noteArtifact}
                loading={loadingArtifacts}
                onSaved={upsertArtifact}
                onEnsureNote={() => void handleEnsureNote()}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
