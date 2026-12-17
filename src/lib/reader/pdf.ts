export type ExtractedPdf = {
  text: string;
  pageCount: number;
};

/**
 * 服务端解析 PDF：统计页数并提取纯文本（不做 OCR）。
 */
export async function extractPdfDocument(
  buffer: Buffer,
): Promise<ExtractedPdf> {
  if (buffer.length < 5 || buffer.subarray(0, 5).toString("latin1") !== "%PDF-") {
    throw new Error("INVALID_PDF");
  }

  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = pdfjs.getDocument({
    data: new Uint8Array(buffer),
    useSystemFonts: true,
    useWorkerFetch: false,
  });

  try {
    const doc = await loadingTask.promise;
    const pageTexts: string[] = [];
    for (let pageNumber = 1; pageNumber <= doc.numPages; pageNumber += 1) {
      const page = await doc.getPage(pageNumber);
      const content = await page.getTextContent();
      const text = content.items
        .map((item) => ("str" in item ? item.str : ""))
        .join(" ")
        .replace(/\s+/g, " ")
        .trim();
      pageTexts.push(text);
      page.cleanup();
    }
    return {
      text: pageTexts.join("\n\n").trim(),
      pageCount: doc.numPages,
    };
  } finally {
    await loadingTask.destroy().catch(() => undefined);
  }
}
