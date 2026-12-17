import mammoth from "mammoth";
import { marked } from "marked";
import sanitizeHtml from "sanitize-html";
import { PAGE_CHAR_BUDGET } from "@/lib/library/constants";
import {
  htmlToBlocks,
  htmlToPlainText,
  paginateBlocks,
  textToHtmlBlocks,
} from "./paginate";

export type TextDocumentFormat = "TXT" | "MARKDOWN" | "DOCX" | "HTML";

export type ConvertedDocument = {
  pages: string[];
  pageCount: number;
  extractedText: string;
};

const ALLOWED_TAGS = [
  "p",
  "br",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "ul",
  "ol",
  "li",
  "strong",
  "b",
  "em",
  "i",
  "u",
  "s",
  "blockquote",
  "code",
  "pre",
  "table",
  "thead",
  "tbody",
  "tr",
  "th",
  "td",
  "hr",
  "span",
  "a",
];

const SANITIZE_OPTIONS: sanitizeHtml.IOptions = {
  allowedTags: ALLOWED_TAGS,
  allowedAttributes: {
    a: ["href", "title", "rel"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  allowedSchemesAppliedToAttributes: ["href"],
  disallowedTagsMode: "discard",
  nonTextTags: ["script", "style", "textarea", "option", "noscript"],
  transformTags: {
    a: (tagName, attribs) => {
      const next: Record<string, string> = { ...attribs };
      if (next.href) {
        next.rel = "noopener noreferrer";
      } else {
        delete next.href;
        delete next.rel;
      }
      return { tagName, attribs: next };
    },
  },
};

export function sanitizeReaderHtml(html: string): string {
  return sanitizeHtml(html, SANITIZE_OPTIONS);
}

function stripBom(text: string): string {
  return text.replace(/^\uFEFF/, "");
}

function finalizePages(blocks: string[]): string[] {
  const pages = paginateBlocks(blocks, PAGE_CHAR_BUDGET).map((page) =>
    sanitizeReaderHtml(page),
  );
  return pages.length > 0 ? pages : [""];
}

/**
 * 将文本类文档统一转换为安全的分页 HTML 与纯文本正文。
 */
export async function convertTextDocument(
  format: TextDocumentFormat,
  buffer: Buffer,
): Promise<ConvertedDocument> {
  let pages: string[];
  let extractedText: string;

  if (format === "TXT") {
    const text = stripBom(buffer.toString("utf8")).replace(/\r\n?/g, "\n");
    pages = finalizePages(textToHtmlBlocks(text));
    extractedText = text.trim();
  } else if (format === "MARKDOWN") {
    const markdown = stripBom(buffer.toString("utf8"));
    const rawHtml = await marked.parse(markdown, { async: false, gfm: true });
    const safeHtml = sanitizeReaderHtml(rawHtml);
    pages = finalizePages(htmlToBlocks(safeHtml));
    extractedText = htmlToPlainText(pages.join("\n"));
  } else if (format === "DOCX") {
    const result = await mammoth.convertToHtml({ buffer });
    const safeHtml = sanitizeReaderHtml(result.value ?? "");
    pages = finalizePages(htmlToBlocks(safeHtml));
    extractedText = htmlToPlainText(pages.join("\n"));
  } else {
    const html = stripBom(buffer.toString("utf8"));
    const safeHtml = sanitizeReaderHtml(html);
    pages = finalizePages(htmlToBlocks(safeHtml));
    extractedText = htmlToPlainText(pages.join("\n"));
  }

  return {
    pages,
    pageCount: pages.length,
    extractedText,
  };
}
