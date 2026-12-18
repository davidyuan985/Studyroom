"use client";

import { useState, type ReactNode } from "react";
import type { ResourceAssetDto } from "@/lib/library/queries";
import { AiChatSidebar } from "./ai-chat-sidebar";
import { ResourceReader, type ReaderFormat } from "./resource-reader";

type ReaderWorkspaceProps = {
  resourceId: string;
  title: string;
  format: ReaderFormat;
  pageCount: number;
  initialPage: number;
  assets: ResourceAssetDto[];
  extractedText: string;
  suggestions: string[];
  hasText: boolean;
  header: ReactNode;
};

export function ReaderWorkspace({
  resourceId,
  title,
  format,
  pageCount,
  initialPage,
  assets,
  extractedText,
  suggestions,
  hasText,
  header,
}: ReaderWorkspaceProps) {
  const [currentPage, setCurrentPage] = useState(initialPage);

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_370px] lg:items-start xl:grid-cols-[minmax(0,1fr)_390px]">
      <div className="min-w-0 space-y-5">
        {header}
        <ResourceReader
          resourceId={resourceId}
          format={format}
          pageCount={pageCount}
          initialPage={initialPage}
          assets={assets}
          extractedText={extractedText}
          onPageChange={setCurrentPage}
        />
      </div>

      <AiChatSidebar
        resourceId={resourceId}
        resourceTitle={title}
        hasText={hasText}
        suggestions={suggestions}
        currentPage={currentPage}
        pageCount={pageCount}
      />
    </div>
  );
}
