"use client";

import type { ResourceAssetDto } from "@/lib/library/queries";

type ImageGroupViewerProps = {
  resourceId: string;
  page: number;
  assets: ResourceAssetDto[];
};

export function ImageGroupViewer({
  resourceId,
  page,
  assets,
}: ImageGroupViewerProps) {
  const images = assets
    .filter((asset) => asset.kind === "IMAGE")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const current = images[page - 1];

  if (!current) {
    return (
      <div className="rounded-2xl border border-dashed border-line bg-card px-4 py-14 text-center text-sm text-ink-soft">
        该图片组暂无图片
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-line bg-card p-3 shadow-sm sm:p-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        key={current.id}
        src={`/api/resources/${resourceId}/file?asset=${current.id}`}
        alt={current.fileName}
        loading="lazy"
        className="mx-auto block max-h-[75vh] w-auto max-w-full rounded-xl border border-line bg-white object-contain"
        data-testid="reader-image"
      />
      <p className="mt-2 text-center text-xs text-ink-soft">
        {current.fileName}
      </p>
    </div>
  );
}
