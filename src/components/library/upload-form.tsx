"use client";

import {
  ArrowLeft,
  FileText,
  Image as ImageIcon,
  Plus,
  UploadCloud,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ALLOWED_UPLOAD_ACCEPT,
  DOCUMENT_EXTENSION_FORMATS,
  IMAGE_EXTENSION_MIMES,
  MAX_DOC_BYTES,
  MAX_IMAGES,
  MAX_IMAGE_BYTES,
  MAX_IMAGE_TOTAL_BYTES,
} from "@/lib/library/constants";
import {
  ANSWER_REQUIRED_MATERIAL_TYPES,
  ANSWER_STATUS_LABELS,
  ANSWER_STATUSES,
  MATERIAL_TYPES,
  MATERIAL_TYPE_LABELS,
  type AnswerStatusValue,
  type MaterialTypeValue,
} from "@/lib/library/labels";
import type { CourseDto, SubjectDto } from "@/lib/library/queries";
import { RESOURCE_CATEGORY_LABELS, formatFileSize } from "@/lib/format";

type CategoryValue = "COURSE_MATERIAL" | "BOOK_ARTICLE" | "GENERAL";

type SelectedFile = {
  key: string;
  file: File;
  previewUrl?: string;
};

type UploadFormProps = {
  initialSubjects: SubjectDto[];
  initialCourses: CourseDto[];
  preset: {
    subjectId: string;
    courseId: string;
    materialType?: MaterialTypeValue;
  };
};

const inputClass =
  "w-full rounded-xl border border-line bg-card px-3 py-2 text-sm text-ink outline-none transition placeholder:text-ink-soft/70 focus:border-accent/60 disabled:opacity-60";

const SEMESTER_OPTIONS = ["2026 秋季", "2026 春季", "2025 秋季", "2025 春季"];

function fileKind(name: string): "doc" | "image" | null {
  const match = /\.([^.]+)$/.exec(name.toLowerCase());
  if (!match) return null;
  const ext = `.${match[1]}`;
  if (DOCUMENT_EXTENSION_FORMATS[ext]) return "doc";
  if (IMAGE_EXTENSION_MIMES[ext]) return "image";
  return null;
}

function validateFiles(files: File[]): string | null {
  if (files.length === 0) return "请选择要上传的文件";
  let docCount = 0;
  let imageCount = 0;
  let imageTotal = 0;

  for (const file of files) {
    const kind = fileKind(file.name);
    if (!kind) {
      return `仅支持 PDF、TXT、DOCX、Markdown、HTML 或图片组：${file.name}`;
    }
    if (kind === "doc") {
      docCount += 1;
      if (file.size > MAX_DOC_BYTES) return "文档大小不能超过 20 MB";
    } else {
      imageCount += 1;
      if (file.size > MAX_IMAGE_BYTES) {
        return `单张图片不能超过 10 MB：${file.name}`;
      }
      imageTotal += file.size;
    }
  }

  if (docCount > 0 && imageCount > 0) return "不能同时上传文档和图片";
  if (docCount > 1) return "一次只能上传一个文档";
  if (imageCount > MAX_IMAGES) return `图片组最多上传 ${MAX_IMAGES} 张`;
  if (imageTotal > MAX_IMAGE_TOTAL_BYTES) return "图片组总大小不能超过 50 MB";
  return null;
}

export function UploadForm({
  initialSubjects,
  initialCourses,
  preset,
}: UploadFormProps) {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlsRef = useRef<string[]>([]);

  const [subjects, setSubjects] = useState<SubjectDto[]>(initialSubjects);
  const [courses, setCourses] = useState<CourseDto[]>(initialCourses);

  const [selected, setSelected] = useState<SelectedFile[]>([]);
  const [dragActive, setDragActive] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);

  const initialCategory: CategoryValue = preset.courseId
    ? "COURSE_MATERIAL"
    : preset.materialType &&
        ["COURSEWARE", "EXERCISE", "EXAM", "ANSWER"].includes(preset.materialType)
      ? "COURSE_MATERIAL"
      : "GENERAL";

  const [category, setCategory] = useState<CategoryValue>(initialCategory);
  const [subjectId, setSubjectId] = useState(preset.subjectId);
  const [courseId, setCourseId] = useState(preset.courseId);
  const [materialType, setMaterialType] = useState<MaterialTypeValue>(
    preset.materialType ??
      (initialCategory === "COURSE_MATERIAL" ? "COURSEWARE" : "OTHER"),
  );
  const [answerStatus, setAnswerStatus] = useState<AnswerStatusValue>(
    preset.materialType && ANSWER_REQUIRED_MATERIAL_TYPES.includes(preset.materialType)
      ? "WITH_ANSWER"
      : "NOT_APPLICABLE",
  );
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [semester, setSemester] = useState("");
  const [tags, setTags] = useState("");

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [progress, setProgress] = useState(0);

  // 快速新建科目
  const [showSubjectForm, setShowSubjectForm] = useState(false);
  const [subjectName, setSubjectName] = useState("");
  const [subjectAliases, setSubjectAliases] = useState("");
  const [subjectDescription, setSubjectDescription] = useState("");
  const [subjectError, setSubjectError] = useState<string | null>(null);
  const [creatingSubject, setCreatingSubject] = useState(false);

  // 快速新建课程
  const [showCourseForm, setShowCourseForm] = useState(false);
  const [courseTitle, setCourseTitle] = useState("");
  const [courseCode, setCourseCode] = useState("");
  const [courseSemester, setCourseSemester] = useState("");
  const [courseError, setCourseError] = useState<string | null>(null);
  const [creatingCourse, setCreatingCourse] = useState(false);

  useEffect(() => {
    return () => {
      for (const url of previewUrlsRef.current) {
        URL.revokeObjectURL(url);
      }
      previewUrlsRef.current = [];
    };
  }, []);

  const visibleCourses = useMemo(() => {
    if (!subjectId) return courses;
    return courses.filter((course) => course.subject?.id === subjectId);
  }, [courses, subjectId]);

  const answerRequired = ANSWER_REQUIRED_MATERIAL_TYPES.includes(materialType);

  const addFiles = (fileList: FileList | File[]) => {
    const incoming = Array.from(fileList);
    if (incoming.length === 0) return;
    const combined = [...selected.map((item) => item.file), ...incoming];
    const validationError = validateFiles(combined);
    if (validationError) {
      setFileError(validationError);
      return;
    }
    setFileError(null);
    const nextItems: SelectedFile[] = incoming.map((file) => {
      let previewUrl: string | undefined;
      if (fileKind(file.name) === "image") {
        previewUrl = URL.createObjectURL(file);
        previewUrlsRef.current.push(previewUrl);
      }
      return {
        key: `${file.name}-${file.size}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        previewUrl,
      };
    });
    setSelected((prev) => [...prev, ...nextItems]);
  };

  const removeSelected = (key: string) => {
    setSelected((prev) => {
      const target = prev.find((item) => item.key === key);
      if (target?.previewUrl) {
        URL.revokeObjectURL(target.previewUrl);
        previewUrlsRef.current = previewUrlsRef.current.filter(
          (url) => url !== target.previewUrl,
        );
      }
      return prev.filter((item) => item.key !== key);
    });
    setFileError(null);
  };

  const handleCategoryChange = (next: CategoryValue) => {
    setCategory(next);
    if (next === "COURSE_MATERIAL") {
      setMaterialType("COURSEWARE");
      setAnswerStatus("NOT_APPLICABLE");
    } else {
      setMaterialType("OTHER");
      setAnswerStatus("NOT_APPLICABLE");
    }
  };

  const handleMaterialTypeChange = (next: MaterialTypeValue) => {
    setMaterialType(next);
    if (ANSWER_REQUIRED_MATERIAL_TYPES.includes(next)) {
      if (answerStatus === "NOT_APPLICABLE") setAnswerStatus("WITH_ANSWER");
    } else {
      setAnswerStatus("NOT_APPLICABLE");
    }
  };

  const handleCreateSubject = async () => {
    if (creatingSubject) return;
    setSubjectError(null);
    if (!subjectName.trim()) {
      setSubjectError("请输入科目名称");
      return;
    }
    setCreatingSubject(true);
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
      setSubjects((prev) => [...prev, data.subject as SubjectDto]);
      setSubjectId(data.subject.id);
      setCourseId("");
      setSubjectName("");
      setSubjectAliases("");
      setSubjectDescription("");
      setShowSubjectForm(false);
    } catch (err) {
      setSubjectError(err instanceof Error ? err.message : "创建科目失败");
    } finally {
      setCreatingSubject(false);
    }
  };

  const handleCreateCourse = async () => {
    if (creatingCourse) return;
    setCourseError(null);
    if (!subjectId) {
      setCourseError("请先选择所属科目");
      return;
    }
    if (!courseTitle.trim()) {
      setCourseError("请输入课程名称");
      return;
    }
    setCreatingCourse(true);
    try {
      const response = await fetch("/api/courses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: courseTitle,
          subjectId,
          code: courseCode,
          semester: courseSemester || semester,
        }),
      });
      const data = (await response.json().catch(() => null)) as
        | { course?: CourseDto; error?: string }
        | null;
      if (!response.ok || !data?.course) {
        throw new Error(data?.error ?? "创建课程失败");
      }
      setCourses((prev) => [...prev, data.course as CourseDto]);
      setCourseId(data.course.id);
      if (!semester && courseSemester) setSemester(courseSemester);
      setCourseTitle("");
      setCourseCode("");
      setCourseSemester("");
      setShowCourseForm(false);
    } catch (err) {
      setCourseError(err instanceof Error ? err.message : "创建课程失败");
    } finally {
      setCreatingCourse(false);
    }
  };

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError(null);

    if (selected.length === 0) {
      setError("请选择要上传的文件");
      return;
    }
    if (!title.trim()) {
      setError("请输入资料标题");
      return;
    }
    if (category === "COURSE_MATERIAL" && !courseId) {
      setError("课程资料必须选择所属课程");
      return;
    }
    if (answerRequired && answerStatus === "NOT_APPLICABLE") {
      setError("请选择答案状态");
      return;
    }

    const formData = new FormData();
    for (const item of selected) {
      formData.append("files", item.file);
    }
    formData.append("title", title.trim());
    formData.append("description", description.trim());
    formData.append("category", category);
    formData.append("subjectId", subjectId);
    formData.append("courseId", courseId);
    formData.append("materialType", materialType);
    formData.append("answerStatus", answerRequired ? answerStatus : "NOT_APPLICABLE");
    formData.append("semester", semester.trim());
    formData.append("tags", tags.trim());

    setSubmitting(true);
    setProgress(0);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/resources");
    xhr.upload.onprogress = (progressEvent) => {
      if (progressEvent.lengthComputable) {
        setProgress(Math.round((progressEvent.loaded / progressEvent.total) * 100));
      }
    };
    xhr.onload = () => {
      setSubmitting(false);
      setProgress(0);
      let data: { id?: string; error?: string } | null = null;
      try {
        data = JSON.parse(xhr.responseText) as { id?: string; error?: string };
      } catch {
        data = null;
      }
      if (xhr.status >= 200 && xhr.status < 300 && data?.id) {
        router.push(`/library/${data.id}`);
        return;
      }
      setError(data?.error ?? "上传失败，请稍后重试");
    };
    xhr.onerror = () => {
      setSubmitting(false);
      setProgress(0);
      setError("上传失败，请检查网络后重试");
    };
    xhr.send(formData);
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div>
        <Link
          href="/library"
          className="inline-flex items-center gap-1.5 text-sm text-ink-soft transition hover:text-accent"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          返回资料库
        </Link>
        <h1 className="mt-3 font-serif text-2xl font-semibold text-ink sm:text-3xl">
          上传资料
        </h1>
        <p className="mt-1.5 text-sm text-ink-soft">
          上传一个文档或一组图片，填写资料信息后即可在资料库中在线阅读、下载与收藏。
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-danger/30 bg-danger/5 px-4 py-3 text-sm text-danger"
          >
            {error}
          </div>
        ) : null}

        {/* 拖拽上传区 */}
        <section className="rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
          <h2 className="font-serif text-lg font-semibold text-ink">选择文件</h2>
          <p className="mt-1 text-xs leading-relaxed text-ink-soft">
            支持 PDF、TXT、DOCX、Markdown、HTML 单个文档（≤ 20 MB），或 1–20 张 PNG / JPG / WEBP 图片组（单张 ≤ 10 MB、合计 ≤ 50 MB）。图片组不做 OCR，不提取正文。
          </p>

          <div
            onDragOver={(event) => {
              event.preventDefault();
              setDragActive(true);
            }}
            onDragLeave={(event) => {
              event.preventDefault();
              setDragActive(false);
            }}
            onDrop={(event) => {
              event.preventDefault();
              setDragActive(false);
              if (event.dataTransfer.files.length > 0) {
                addFiles(event.dataTransfer.files);
              }
            }}
            className={`mt-4 rounded-2xl border-2 border-dashed p-6 text-center transition sm:p-8 ${
              dragActive
                ? "border-accent bg-accent/5"
                : "border-line bg-paper/50 hover:border-accent/50"
            }`}
          >
            <UploadCloud
              className="mx-auto h-9 w-9 text-accent"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm text-ink">
              把文件拖到这里，或者
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="mx-1 font-medium text-accent underline-offset-4 hover:underline"
              >
                点击选择文件
              </button>
            </p>
            <p className="mt-1 text-xs text-ink-soft">
              单文档或多张图片（不可混合）
            </p>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ALLOWED_UPLOAD_ACCEPT}
              aria-label="选择要上传的文件"
              className="sr-only"
              onChange={(event) => {
                if (event.target.files && event.target.files.length > 0) {
                  addFiles(event.target.files);
                }
                event.target.value = "";
              }}
            />
          </div>

          {fileError ? (
            <p role="alert" className="mt-3 text-sm text-danger">
              {fileError}
            </p>
          ) : null}

          {selected.length > 0 ? (
            <ul className="mt-4 space-y-2" aria-label="已选文件">
              {selected.map((item) => (
                <li
                  key={item.key}
                  className="flex items-center gap-3 rounded-xl border border-line bg-paper/50 px-3 py-2"
                >
                  {item.previewUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={item.previewUrl}
                      alt={item.file.name}
                      className="h-12 w-12 shrink-0 rounded-lg border border-line object-cover"
                    />
                  ) : (
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-paper-deep text-accent">
                      {fileKind(item.file.name) === "image" ? (
                        <ImageIcon className="h-5 w-5" aria-hidden="true" />
                      ) : (
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      )}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">
                      {item.file.name}
                    </p>
                    <p className="text-xs text-ink-soft">
                      {formatFileSize(item.file.size)}
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label={`移除 ${item.file.name}`}
                    onClick={() => removeSelected(item.key)}
                    className="rounded-lg p-1.5 text-ink-soft transition hover:bg-paper-deep hover:text-danger"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          ) : null}
        </section>

        {/* 元数据 */}
        <section className="space-y-4 rounded-2xl border border-line bg-card p-5 shadow-sm sm:p-6">
          <h2 className="font-serif text-lg font-semibold text-ink">资料信息</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-ink-soft">标题 *</span>
              <input
                type="text"
                required
                maxLength={100}
                aria-label="资料标题"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="例如：高等数学 第 3 章 导数与微分 课件"
                className={inputClass}
                disabled={submitting}
              />
            </label>

            <label className="block space-y-1.5 sm:col-span-2">
              <span className="text-xs font-medium text-ink-soft">简介</span>
              <textarea
                rows={3}
                maxLength={500}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="简单说明这份资料的内容与适用场景"
                className={`${inputClass} resize-y`}
                disabled={submitting}
              />
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">分区 *</span>
              <select
                aria-label="分区"
                value={category}
                onChange={(event) =>
                  handleCategoryChange(event.target.value as CategoryValue)
                }
                className={inputClass}
                disabled={submitting}
              >
                {Object.entries(RESOURCE_CATEGORY_LABELS).map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">资料类型 *</span>
              <select
                aria-label="资料类型"
                value={materialType}
                onChange={(event) =>
                  handleMaterialTypeChange(event.target.value as MaterialTypeValue)
                }
                className={inputClass}
                disabled={submitting}
              >
                {MATERIAL_TYPES.map((value) => (
                  <option key={value} value={value}>
                    {MATERIAL_TYPE_LABELS[value]}
                  </option>
                ))}
              </select>
            </label>

            <div className="space-y-1.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink-soft">
                  所属科目{category === "COURSE_MATERIAL" ? " *" : ""}
                </span>
                <div className="flex gap-2">
                  <select
                    aria-label="所属科目"
                    value={subjectId}
                    onChange={(event) => {
                      setSubjectId(event.target.value);
                      setCourseId("");
                    }}
                    className={inputClass}
                    disabled={submitting}
                  >
                    <option value="">不选择科目</option>
                    {subjects.map((subject) => (
                      <option key={subject.id} value={subject.id}>
                        {subject.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label="新建科目"
                    onClick={() => {
                      setShowSubjectForm((prev) => !prev);
                      setSubjectError(null);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-line px-3 text-sm text-accent transition hover:border-accent/50"
                    disabled={submitting}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    新建
                  </button>
                </div>
              </label>

              {showSubjectForm ? (
                <div className="space-y-2 rounded-xl border border-dashed border-line bg-paper/60 p-3">
                  <input
                    type="text"
                    value={subjectName}
                    onChange={(event) => setSubjectName(event.target.value)}
                    placeholder="科目名称（1–30 字）"
                    aria-label="新科目名称"
                    className={inputClass}
                    disabled={creatingSubject}
                  />
                  <input
                    type="text"
                    value={subjectAliases}
                    onChange={(event) => setSubjectAliases(event.target.value)}
                    placeholder="别名，用逗号分隔（可选）"
                    aria-label="新科目别名"
                    className={inputClass}
                    disabled={creatingSubject}
                  />
                  <input
                    type="text"
                    value={subjectDescription}
                    onChange={(event) => setSubjectDescription(event.target.value)}
                    placeholder="科目简介（可选）"
                    aria-label="新科目简介"
                    className={inputClass}
                    disabled={creatingSubject}
                  />
                  {subjectError ? (
                    <p className="text-xs text-danger">{subjectError}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCreateSubject()}
                      disabled={creatingSubject}
                      className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition hover:bg-accent-deep disabled:opacity-60"
                    >
                      {creatingSubject ? "创建中…" : "保存科目"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowSubjectForm(false);
                        setSubjectError(null);
                      }}
                      className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-soft"
                    >
                      取消
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            <div className="space-y-1.5">
              <label className="block space-y-1.5">
                <span className="text-xs font-medium text-ink-soft">
                  所属课程{category === "COURSE_MATERIAL" ? " *" : ""}
                </span>
                <div className="flex gap-2">
                  <select
                    aria-label="所属课程"
                    value={courseId}
                    onChange={(event) => setCourseId(event.target.value)}
                    className={inputClass}
                    disabled={submitting}
                  >
                    <option value="">不选择课程</option>
                    {visibleCourses.map((course) => (
                      <option key={course.id} value={course.id}>
                        {course.title}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    aria-label="新建课程"
                    onClick={() => {
                      setShowCourseForm((prev) => !prev);
                      setCourseError(null);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-line px-3 text-sm text-accent transition hover:border-accent/50"
                    disabled={submitting}
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                    新建
                  </button>
                </div>
              </label>

              {showCourseForm ? (
                <div className="space-y-2 rounded-xl border border-dashed border-line bg-paper/60 p-3">
                  <input
                    type="text"
                    value={courseTitle}
                    onChange={(event) => setCourseTitle(event.target.value)}
                    placeholder="课程名称（必填）"
                    aria-label="新课程名称"
                    className={inputClass}
                    disabled={creatingCourse}
                  />
                  <div className="grid gap-2 sm:grid-cols-2">
                    <input
                      type="text"
                      value={courseCode}
                      onChange={(event) => setCourseCode(event.target.value)}
                      placeholder="课程代码（可选）"
                      aria-label="新课程代码"
                      className={inputClass}
                      disabled={creatingCourse}
                    />
                    <input
                      type="text"
                      value={courseSemester}
                      onChange={(event) => setCourseSemester(event.target.value)}
                      placeholder="学期（可选）"
                      aria-label="新课程学期"
                      className={inputClass}
                      disabled={creatingCourse}
                    />
                  </div>
                  {courseError ? (
                    <p className="text-xs text-danger">{courseError}</p>
                  ) : null}
                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => void handleCreateCourse()}
                      disabled={creatingCourse}
                      className="rounded-lg bg-accent px-3 py-1.5 text-xs font-medium text-white transition hover:bg-accent-deep disabled:opacity-60"
                    >
                      {creatingCourse ? "创建中…" : "保存课程"}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setShowCourseForm(false);
                        setCourseError(null);
                      }}
                      className="rounded-lg border border-line px-3 py-1.5 text-xs text-ink-soft"
                    >
                      取消
                    </button>
                  </div>
                </div>
              ) : null}
            </div>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">答案状态 *</span>
              <select
                aria-label="答案状态"
                value={answerRequired ? answerStatus : "NOT_APPLICABLE"}
                onChange={(event) =>
                  setAnswerStatus(event.target.value as AnswerStatusValue)
                }
                className={inputClass}
                disabled={submitting || !answerRequired}
              >
                {answerRequired ? (
                  ANSWER_STATUSES.filter((status) => status !== "NOT_APPLICABLE").map(
                    (status) => (
                      <option key={status} value={status}>
                        {ANSWER_STATUS_LABELS[status]}
                      </option>
                    ),
                  )
                ) : (
                  <option value="NOT_APPLICABLE">
                    {ANSWER_STATUS_LABELS.NOT_APPLICABLE}
                  </option>
                )}
              </select>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">学期</span>
              <input
                type="text"
                list="upload-semester-options"
                maxLength={30}
                value={semester}
                onChange={(event) => setSemester(event.target.value)}
                placeholder="例如：2026 秋季"
                className={inputClass}
                disabled={submitting}
              />
              <datalist id="upload-semester-options">
                {SEMESTER_OPTIONS.map((option) => (
                  <option key={option} value={option} />
                ))}
              </datalist>
            </label>

            <label className="block space-y-1.5">
              <span className="text-xs font-medium text-ink-soft">
                标签（逗号分隔，最多 8 个）
              </span>
              <input
                type="text"
                value={tags}
                onChange={(event) => setTags(event.target.value)}
                placeholder="例如：记忆, 复习策略"
                className={inputClass}
                disabled={submitting}
              />
            </label>
          </div>
        </section>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-end">
          {submitting ? (
            <div className="flex flex-1 items-center gap-3">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper-deep">
                <div
                  className="h-full rounded-full bg-accent transition-all"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <span className="text-xs text-ink-soft">上传中… {progress}%</span>
            </div>
          ) : null}
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 text-sm font-medium text-white shadow-sm transition hover:bg-accent-deep disabled:opacity-60"
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            {submitting ? "上传中…" : "上传并发布"}
          </button>
        </div>
      </form>
    </div>
  );
}
