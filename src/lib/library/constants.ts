export const MAX_DOC_BYTES = 20 * 1024 * 1024;
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;
export const MAX_IMAGES = 20;
export const MAX_IMAGE_TOTAL_BYTES = 50 * 1024 * 1024;

export const PAGE_CHAR_BUDGET = 3000;
export const DEFAULT_PAGE_SIZE = 12;
export const MAX_PAGE_SIZE = 48;

export type UploadDocumentFormat = "PDF" | "TXT" | "DOCX" | "MARKDOWN" | "HTML";

export const DOCUMENT_EXTENSION_FORMATS: Record<
  string,
  { format: UploadDocumentFormat; mimeType: string }
> = {
  ".pdf": { format: "PDF", mimeType: "application/pdf" },
  ".txt": { format: "TXT", mimeType: "text/plain; charset=utf-8" },
  ".docx": {
    format: "DOCX",
    mimeType:
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  },
  ".md": { format: "MARKDOWN", mimeType: "text/markdown; charset=utf-8" },
  ".markdown": {
    format: "MARKDOWN",
    mimeType: "text/markdown; charset=utf-8",
  },
  ".html": { format: "HTML", mimeType: "text/html; charset=utf-8" },
  ".htm": { format: "HTML", mimeType: "text/html; charset=utf-8" },
};

export const IMAGE_EXTENSION_MIMES: Record<string, string> = {
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".webp": "image/webp",
};

export const ALLOWED_UPLOAD_ACCEPT =
  ".pdf,.txt,.docx,.md,.markdown,.html,.htm,.png,.jpg,.jpeg,.webp";

function startsWithBytes(buffer: Buffer, bytes: number[]): boolean {
  if (buffer.length < bytes.length) return false;
  return bytes.every((byte, index) => buffer[index] === byte);
}

export function matchesMagic(
  format: UploadDocumentFormat | "PNG" | "JPEG" | "WEBP",
  buffer: Buffer,
): boolean {
  switch (format) {
    case "PDF":
      return buffer.subarray(0, 5).toString("latin1") === "%PDF-";
    case "DOCX":
      return startsWithBytes(buffer, [0x50, 0x4b]);
    case "PNG":
      return startsWithBytes(buffer, [0x89, 0x50, 0x4e, 0x47]);
    case "JPEG":
      return startsWithBytes(buffer, [0xff, 0xd8, 0xff]);
    case "WEBP":
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("latin1") === "RIFF" &&
        buffer.subarray(8, 12).toString("latin1") === "WEBP"
      );
    case "TXT":
    case "MARKDOWN":
    case "HTML":
      return !buffer.includes(0);
    default:
      return false;
  }
}
