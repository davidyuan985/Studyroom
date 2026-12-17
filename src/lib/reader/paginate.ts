import { Parser } from "htmlparser2";
import { PAGE_CHAR_BUDGET } from "@/lib/library/constants";

const VOID_TAGS = new Set([
  "area",
  "base",
  "br",
  "col",
  "embed",
  "hr",
  "img",
  "input",
  "link",
  "meta",
  "param",
  "source",
  "track",
  "wbr",
]);

const BLOCK_TAGS = new Set([
  "p",
  "div",
  "br",
  "li",
  "ul",
  "ol",
  "h1",
  "h2",
  "h3",
  "h4",
  "h5",
  "h6",
  "tr",
  "table",
  "blockquote",
  "pre",
  "hr",
]);

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function escapeAttribute(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

function serializeAttributes(attribs: Record<string, string>): string {
  return Object.entries(attribs)
    .map(([key, value]) => ` ${key}="${escapeAttribute(value ?? "")}"`)
    .join("");
}

/**
 * 将纯文本按空行/换行拆成 <p> 段落块；超长段落按字符预算切分。
 */
export function textToHtmlBlocks(
  text: string,
  budget: number = PAGE_CHAR_BUDGET,
): string[] {
  const normalized = text.replace(/\r\n?/g, "\n").replace(/^\uFEFF/, "");
  const paragraphs = normalized
    .split(/\n+/)
    .map((line) => line.trim())
    .filter(Boolean);

  const blocks: string[] = [];
  for (const paragraph of paragraphs) {
    if (paragraph.length <= budget) {
      blocks.push(`<p>${escapeHtml(paragraph)}</p>`);
      continue;
    }
    for (let start = 0; start < paragraph.length; start += budget) {
      blocks.push(`<p>${escapeHtml(paragraph.slice(start, start + budget))}</p>`);
    }
  }
  return blocks;
}

/**
 * 将已清洗的 HTML 在顶层拆分为块级 HTML 片段并重新序列化。
 */
export function htmlToBlocks(html: string): string[] {
  const blocks: string[] = [];
  let current = "";
  let depth = 0;
  let skipDepth = 0;

  const flush = () => {
    const trimmed = current.trim();
    if (trimmed) blocks.push(trimmed);
    current = "";
  };

  const parser = new Parser(
    {
      onopentag(name, attribs) {
        const tag = name.toLowerCase();
        if (tag === "script" || tag === "style") {
          skipDepth += 1;
          return;
        }
        if (skipDepth > 0) return;
        current += `<${tag}${serializeAttributes(attribs)}>`;
        if (VOID_TAGS.has(tag)) {
          if (depth === 0) flush();
        } else {
          depth += 1;
        }
      },
      ontext(data) {
        if (skipDepth > 0) return;
        if (depth === 0) {
          const trimmed = data.trim();
          if (trimmed) {
            blocks.push(`<p>${escapeHtml(trimmed)}</p>`);
          }
          return;
        }
        current += escapeHtml(data);
      },
      onclosetag(name) {
        const tag = name.toLowerCase();
        if (tag === "script" || tag === "style") {
          if (skipDepth > 0) skipDepth -= 1;
          return;
        }
        if (skipDepth > 0) return;
        if (VOID_TAGS.has(tag)) return;
        depth = Math.max(0, depth - 1);
        current += `</${tag}>`;
        if (depth === 0) flush();
      },
    },
    { decodeEntities: true },
  );

  parser.write(html);
  parser.end();
  if (current.trim()) flush();

  return blocks.filter((block) => {
    const plain = htmlToPlainText(block);
    return plain.length > 0 || /<(hr|br)\b/i.test(block);
  });
}

/**
 * 提取 HTML 纯文本：跳过 script/style，保留段落换行。
 */
export function htmlToPlainText(html: string): string {
  let output = "";
  let skipDepth = 0;

  const parser = new Parser(
    {
      onopentag(name) {
        const tag = name.toLowerCase();
        if (tag === "script" || tag === "style") {
          skipDepth += 1;
          return;
        }
        if (skipDepth === 0 && BLOCK_TAGS.has(tag)) output += "\n";
      },
      ontext(data) {
        if (skipDepth === 0) output += data;
      },
      onclosetag(name) {
        const tag = name.toLowerCase();
        if (tag === "script" || tag === "style") {
          if (skipDepth > 0) skipDepth -= 1;
          return;
        }
        if (skipDepth === 0 && BLOCK_TAGS.has(tag)) output += "\n";
      },
    },
    { decodeEntities: true },
  );

  parser.write(html);
  parser.end();

  return output
    .split("\n")
    .map((line) => line.replace(/[ \t\u00a0]+/g, " ").trim())
    .filter((line, index, lines) => line.length > 0 || (index > 0 && lines[index - 1].length > 0))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * 按字符预算把 HTML 块分页；单个超预算块单独成页。
 */
export function paginateBlocks(
  blocks: string[],
  budget: number = PAGE_CHAR_BUDGET,
): string[] {
  const pages: string[] = [];
  let currentBlocks: string[] = [];
  let currentLength = 0;

  const flush = () => {
    if (currentBlocks.length > 0) {
      pages.push(currentBlocks.join("\n"));
      currentBlocks = [];
      currentLength = 0;
    }
  };

  for (const block of blocks) {
    const length = htmlToPlainText(block).length;
    if (length > budget) {
      flush();
      pages.push(block);
      continue;
    }
    if (currentLength + length > budget && currentBlocks.length > 0) {
      flush();
    }
    currentBlocks.push(block);
    currentLength += length;
  }
  flush();

  return pages.length > 0 ? pages : [""];
}
