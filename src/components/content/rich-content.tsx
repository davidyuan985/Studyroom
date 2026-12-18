"use client";

import katex from "katex";
import { lexer, type Token, type Tokens } from "marked";
import { Fragment, useMemo, type ReactNode } from "react";

type RichContentProps = {
  content: string;
  className?: string;
  compact?: boolean;
  inline?: boolean;
  align?: "left" | "center";
};

type MathEntry = {
  expression: string;
  display: boolean;
  html: string | null;
  fallback: string;
};

const PLACEHOLDER_TEMPLATE = (index: number) => `RCMATHPH${index}END`;
const PLACEHOLDER_ONLY = /^RCMATHPH(\d+)END$/;
const PLACEHOLDER_GLOBAL = /RCMATHPH(\d+)END/g;
const CITATION_BADGE_CLASS =
  "mx-0.5 inline-flex items-center rounded bg-accent/10 px-1.5 py-0.5 align-middle text-[11px] font-semibold text-accent-deep";

function renderKatexHtml(expression: string, display: boolean): string | null {
  try {
    return katex.renderToString(expression, {
      displayMode: display,
      throwOnError: false,
      strict: "ignore",
      trust: false,
      output: "html",
    });
  } catch {
    return null;
  }
}

/** 扫描原文提取数学公式，跳过围栏代码块与行内代码，避免误伤代码中的 $ 符号 */
function protectMath(input: string): { text: string; entries: MathEntry[] } {
  const entries: MathEntry[] = [];
  let out = "";
  let i = 0;
  const length = input.length;

  const pushMath = (expression: string, display: boolean): boolean => {
    const trimmed = expression.trim();
    if (!trimmed) return false;
    const html = renderKatexHtml(trimmed, display);
    const index = entries.length;
    entries.push({
      expression: trimmed,
      display,
      html,
      fallback: display ? `$$${trimmed}$$` : `$${trimmed}$`,
    });
    out += PLACEHOLDER_TEMPLATE(index);
    return true;
  };

  while (i < length) {
    const char = input[i];

    // 围栏代码块起始：整段原样保留
    if ((i === 0 || input[i - 1] === "\n") && (char === "`" || char === "~")) {
      const lineEnd = input.indexOf("\n", i);
      const line = input.slice(i, lineEnd === -1 ? length : lineEnd);
      const fenceMatch = line.match(/^ {0,3}(`{3,}|~{3,})/);
      if (fenceMatch) {
        const fence = fenceMatch[1];
        const fenceChar = fence[0];
        const fenceLength = fence.length;
        let pos = lineEnd === -1 ? length : lineEnd + 1;
        let endPos = length;
        while (pos < length) {
          const nextEnd = input.indexOf("\n", pos);
          const nextLine = input.slice(pos, nextEnd === -1 ? length : nextEnd);
          const closing = nextLine.match(/^ {0,3}(`{3,}|~{3,})\s*$/);
          if (
            closing &&
            closing[1][0] === fenceChar &&
            closing[1].length >= fenceLength
          ) {
            endPos = nextEnd === -1 ? length : nextEnd;
            break;
          }
          if (nextEnd === -1) break;
          pos = nextEnd + 1;
        }
        out += input.slice(i, endPos);
        i = endPos;
        continue;
      }
    }

    // 行内代码：原样保留
    if (char === "`") {
      let run = 1;
      while (i + run < length && input[i + run] === "`") run += 1;
      const ticks = "`".repeat(run);
      const close = input.indexOf(ticks, i + run);
      if (close !== -1) {
        out += input.slice(i, close + run);
        i = close + run;
        continue;
      }
      out += ticks;
      i += run;
      continue;
    }

    // 转义美元符
    if (char === "\\" && input[i + 1] === "$") {
      out += "\\$";
      i += 2;
      continue;
    }

    // 块级公式 $$...$$
    if (char === "$" && input[i + 1] === "$") {
      let search = i + 2;
      let close = -1;
      while (search < length - 1) {
        if (input[search] === "\\" && input[search + 1] === "$") {
          search += 2;
          continue;
        }
        if (input[search] === "$" && input[search + 1] === "$") {
          close = search;
          break;
        }
        search += 1;
      }
      if (close !== -1 && pushMath(input.slice(i + 2, close), true)) {
        i = close + 2;
        continue;
      }
    }

    // 行内公式 $...$
    if (char === "$") {
      let search = i + 1;
      let close = -1;
      while (search < length) {
        const current = input[search];
        if (current === "\\" && input[search + 1] === "$") {
          search += 2;
          continue;
        }
        if (current === "\n") break;
        if (current === "$") {
          const next = input[search + 1];
          // 闭合 $ 后紧跟数字时视为金额等普通文本
          if (next && /\d/.test(next)) {
            search += 1;
            continue;
          }
          close = search;
          break;
        }
        search += 1;
      }
      if (close !== -1) {
        const inner = input.slice(i + 1, close);
        const trimmed = inner.trim();
        if (trimmed && !/^\d+(?:\.\d+)?$/.test(trimmed) && pushMath(inner, false)) {
          i = close + 1;
          continue;
        }
      }
    }

    out += char;
    i += 1;
  }

  return { text: out, entries };
}

function safeHref(href: string | null | undefined): string | null {
  if (!href) return null;
  const trimmed = href.trim();
  if (!trimmed) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol === "http:" || url.protocol === "https:" || url.protocol === "mailto:") {
      return trimmed;
    }
    return null;
  } catch {
    return null;
  }
}

function MathPlaceholder({
  entry,
  block,
}: {
  entry: MathEntry;
  block: boolean;
}) {
  if (!entry.html) {
    return <code>{entry.fallback}</code>;
  }
  return (
    <span
      className={block ? "rich-math rich-math-block" : "rich-math rich-math-inline"}
      data-math-display={entry.display ? "true" : "false"}
      dangerouslySetInnerHTML={{ __html: entry.html }}
    />
  );
}

function renderText(
  text: string,
  entries: MathEntry[],
  keyPrefix: string,
): ReactNode[] {
  const parts = text.split(/(RCMATHPH\d+END|\[\d{1,3}\])/g);
  const nodes: ReactNode[] = [];
  parts.forEach((part, index) => {
    if (!part) return;
    const mathMatch = part.match(PLACEHOLDER_ONLY);
    if (mathMatch) {
      const entry = entries[Number(mathMatch[1])];
      if (entry) {
        nodes.push(
          <MathPlaceholder
            key={`${keyPrefix}-m-${index}`}
            entry={entry}
            block={entry.display}
          />,
        );
        return;
      }
    }
    if (/^\[\d{1,3}\]$/.test(part)) {
      nodes.push(
        <span
          key={`${keyPrefix}-c-${index}`}
          data-citation-badge="true"
          className={CITATION_BADGE_CLASS}
        >
          {part}
        </span>,
      );
      return;
    }
    nodes.push(<Fragment key={`${keyPrefix}-t-${index}`}>{part}</Fragment>);
  });
  return nodes;
}

function renderInlineTokens(
  tokens: Token[] | undefined,
  entries: MathEntry[],
  keyPrefix: string,
): ReactNode[] {
  if (!tokens || tokens.length === 0) return [];
  return tokens.map((token, index) =>
    renderInlineToken(token, entries, `${keyPrefix}-${index}`),
  );
}

function getGenericTokens(token: Token): Token[] | null {
  const candidate = token as unknown as { tokens?: unknown };
  return Array.isArray(candidate.tokens) ? (candidate.tokens as Token[]) : null;
}

function renderInlineToken(
  token: Token,
  entries: MathEntry[],
  key: string,
): ReactNode {
  switch (token.type) {
    case "text": {
      const textToken = token as Tokens.Text;
      const nested = textToken.tokens;
      if (nested && nested.length > 0) {
        return <Fragment key={key}>{renderInlineTokens(nested, entries, key)}</Fragment>;
      }
      return (
        <Fragment key={key}>{renderText(textToken.text ?? textToken.raw ?? "", entries, key)}</Fragment>
      );
    }
    case "escape": {
      const escapeToken = token as Tokens.Escape;
      return (
        <Fragment key={key}>{renderText(escapeToken.text ?? escapeToken.raw ?? "", entries, key)}</Fragment>
      );
    }
    case "strong": {
      const strongToken = token as Tokens.Strong;
      return <strong key={key}>{renderInlineTokens(strongToken.tokens, entries, key)}</strong>;
    }
    case "em": {
      const emToken = token as Tokens.Em;
      return <em key={key}>{renderInlineTokens(emToken.tokens, entries, key)}</em>;
    }
    case "del": {
      const delToken = token as Tokens.Del;
      return <del key={key}>{renderInlineTokens(delToken.tokens, entries, key)}</del>;
    }
    case "codespan": {
      const codeToken = token as Tokens.Codespan;
      return <code key={key}>{codeToken.text}</code>;
    }
    case "br":
      return <br key={key} />;
    case "checkbox": {
      const checkbox = token as Tokens.Checkbox;
      return <Fragment key={key}>{checkbox.checked ? "☑ " : "☐ "}</Fragment>;
    }
    case "link": {
      const linkToken = token as Tokens.Link;
      const children = renderInlineTokens(linkToken.tokens, entries, key);
      const href = safeHref(linkToken.href);
      if (!href) {
        return (
          <span key={key}>
            {children.length > 0 ? children : renderText(linkToken.text ?? "", entries, key)}
          </span>
        );
      }
      return (
        <a
          key={key}
          href={href}
          title={linkToken.title ?? undefined}
          target="_blank"
          rel="noopener noreferrer"
        >
          {children.length > 0 ? children : linkToken.text}
        </a>
      );
    }
    case "image": {
      const imageToken = token as Tokens.Image;
      return (
        <span key={key}>
          {renderText(imageToken.text ?? imageToken.raw ?? "", entries, key)}
        </span>
      );
    }
    case "html": {
      const htmlToken = token as Tokens.HTML;
      return (
        <Fragment key={key}>{renderText(htmlToken.text ?? htmlToken.raw ?? "", entries, key)}</Fragment>
      );
    }
    default: {
      const nested = getGenericTokens(token);
      if (nested && nested.length > 0) {
        return <Fragment key={key}>{renderInlineTokens(nested, entries, key)}</Fragment>;
      }
      const generic = token as unknown as { text?: unknown; raw?: unknown };
      const raw =
        typeof generic.text === "string"
          ? generic.text
          : typeof generic.raw === "string"
            ? generic.raw
            : "";
      return <Fragment key={key}>{renderText(raw, entries, key)}</Fragment>;
    }
  }
}

/** 段落只包含块级公式占位符时直接输出块级公式容器，避免块级元素嵌套在 <p> 中 */
function renderPureBlockMath(
  tokens: Token[] | undefined,
  entries: MathEntry[],
  keyPrefix: string,
): ReactNode[] | null {
  if (!tokens || tokens.length === 0) return null;
  if (!tokens.every((token) => token.type === "text" || token.type === "br")) {
    return null;
  }
  const combined = tokens
    .map((token) =>
      token.type === "text" ? ((token as Tokens.Text).text ?? "") : "\n",
    )
    .join("");
  if (!/^\s*(?:RCMATHPH\d+END\s*)+$/.test(combined)) return null;

  const matches = [...combined.matchAll(PLACEHOLDER_GLOBAL)];
  if (matches.length === 0) return null;

  const parsed = matches.map((match) => entries[Number(match[1])]);
  if (parsed.some((entry) => !entry || !entry.display)) return null;

  return parsed.map((entry, index) => {
    const typedEntry = entry as MathEntry;
    if (typedEntry.html) {
      return (
        <div
          key={`${keyPrefix}-block-${index}`}
          className="rich-math-block"
          data-math-display="true"
          dangerouslySetInnerHTML={{ __html: typedEntry.html }}
        />
      );
    }
    return (
      <div key={`${keyPrefix}-block-${index}`} className="rich-math-block">
        <code>{typedEntry.fallback}</code>
      </div>
    );
  });
}

function renderListItem(
  item: Tokens.ListItem,
  entries: MathEntry[],
  key: string,
): ReactNode {
  const children: ReactNode[] = [];
  const tokens = item.tokens ?? [];
  tokens.forEach((token, index) => {
    const childKey = `${key}-${index}`;
    if (token.type === "text" || token.type === "paragraph") {
      const inlineToken = token as Tokens.Text | Tokens.Paragraph;
      const nested = inlineToken.tokens;
      if (nested && nested.length > 0) {
        if (token.type === "paragraph") {
          children.push(
            <p key={childKey}>{renderInlineTokens(nested, entries, childKey)}</p>,
          );
        } else {
          children.push(
            <Fragment key={childKey}>{renderInlineTokens(nested, entries, childKey)}</Fragment>,
          );
        }
      } else {
        children.push(
          <Fragment key={childKey}>
            {renderText(inlineToken.text ?? "", entries, childKey)}
          </Fragment>,
        );
      }
      return;
    }
    children.push(
      <Fragment key={childKey}>{renderBlockToken(token, entries, childKey)}</Fragment>,
    );
  });

  return (
    <li key={key}>
      {item.task ? (item.checked ? "☑ " : "☐ ") : null}
      {children}
    </li>
  );
}

function renderBlockTokens(
  tokens: Token[] | undefined,
  entries: MathEntry[],
  keyPrefix: string,
): ReactNode[] {
  if (!tokens || tokens.length === 0) return [];
  return tokens.map((token, index) =>
    renderBlockToken(token, entries, `${keyPrefix}-${index}`),
  );
}

function renderBlockToken(
  token: Token,
  entries: MathEntry[],
  key: string,
): ReactNode {
  switch (token.type) {
    case "space":
    case "def":
      return null;
    case "paragraph": {
      const paragraph = token as Tokens.Paragraph;
      const blockMath = renderPureBlockMath(paragraph.tokens, entries, key);
      if (blockMath) {
        return <Fragment key={key}>{blockMath}</Fragment>;
      }
      return <p key={key}>{renderInlineTokens(paragraph.tokens, entries, key)}</p>;
    }
    case "heading": {
      const heading = token as Tokens.Heading;
      const depth = Math.min(Math.max(1, heading.depth), 4);
      const Tag = `h${depth}` as "h1" | "h2" | "h3" | "h4";
      return <Tag key={key}>{renderInlineTokens(heading.tokens, entries, key)}</Tag>;
    }
    case "list": {
      const list = token as Tokens.List;
      const items = list.items.map((item, index) =>
        renderListItem(item, entries, `${key}-i-${index}`),
      );
      if (list.ordered) {
        return (
          <ol key={key} start={typeof list.start === "number" ? list.start : undefined}>
            {items}
          </ol>
        );
      }
      return <ul key={key}>{items}</ul>;
    }
    case "blockquote": {
      const quote = token as Tokens.Blockquote;
      return <blockquote key={key}>{renderBlockTokens(quote.tokens, entries, key)}</blockquote>;
    }
    case "code": {
      const code = token as Tokens.Code;
      return (
        <pre key={key}>
          <code className={code.lang ? `language-${code.lang}` : undefined}>{code.text}</code>
        </pre>
      );
    }
    case "hr":
      return <hr key={key} />;
    case "table": {
      const table = token as Tokens.Table;
      return (
        <div key={key} className="rich-table-wrap">
          <table>
            <thead>
              <tr>
                {table.header.map((cell, index) => (
                  <th
                    key={`${key}-h-${index}`}
                    style={cell.align ? { textAlign: cell.align } : undefined}
                  >
                    {renderInlineTokens(cell.tokens, entries, `${key}-h-${index}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {table.rows.map((row, rowIndex) => (
                <tr key={`${key}-r-${rowIndex}`}>
                  {row.map((cell, cellIndex) => (
                    <td
                      key={`${key}-r-${rowIndex}-c-${cellIndex}`}
                      style={cell.align ? { textAlign: cell.align } : undefined}
                    >
                      {renderInlineTokens(
                        cell.tokens,
                        entries,
                        `${key}-r-${rowIndex}-c-${cellIndex}`,
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    }
    case "html": {
      const htmlToken = token as Tokens.HTML;
      return (
        <p key={key} className="whitespace-pre-wrap">
          {htmlToken.text ?? htmlToken.raw ?? ""}
        </p>
      );
    }
    case "text": {
      const textToken = token as Tokens.Text;
      return (
        <Fragment key={key}>
          {renderText(textToken.text ?? textToken.raw ?? "", entries, key)}
        </Fragment>
      );
    }
    default: {
      const nested = getGenericTokens(token);
      if (nested && nested.length > 0) {
        return <Fragment key={key}>{renderBlockTokens(nested, entries, key)}</Fragment>;
      }
      const generic = token as unknown as { text?: unknown; raw?: unknown };
      const raw =
        typeof generic.text === "string"
          ? generic.text
          : typeof generic.raw === "string"
            ? generic.raw
            : "";
      return (
        <p key={key}>{renderText(raw, entries, key)}</p>
      );
    }
  }
}

export function RichContent({
  content,
  className,
  compact = false,
  inline = false,
  align = "left",
}: RichContentProps) {
  const prepared = useMemo(() => protectMath(content), [content]);
  const tokens = useMemo(
    () => lexer(prepared.text, { gfm: true, breaks: true }),
    [prepared.text],
  );

  const classes = [
    "rich-content",
    compact ? "rich-content--compact" : "",
    inline ? "rich-content--inline" : "",
    align === "center" ? "rich-content--center" : "",
    className ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className={classes} data-rich-content="true">
      {renderBlockTokens(tokens, prepared.entries, "rc")}
    </div>
  );
}
