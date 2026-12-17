"use client";

import { Maximize2, ZoomIn, ZoomOut } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import type { MindNode, MindmapContent } from "@/lib/ai/schemas";

type PositionedNode = {
  id: string;
  label: string;
  depth: number;
  x: number;
  y: number;
  width: number;
  height: number;
  lines: string[];
  isRoot: boolean;
};

type Edge = {
  from: string;
  to: string;
};

type MapLayout = {
  nodes: PositionedNode[];
  edges: Edge[];
  width: number;
  height: number;
};

const NODE_PALETTE = [
  { fill: "#8c6a4a", stroke: "#6f5138", text: "#ffffff" },
  { fill: "#fffaf0", stroke: "#d9c6a8", text: "#2e2a24" },
  { fill: "#f3f7f2", stroke: "#b9cdbc", text: "#2e2a24" },
  { fill: "#fbf6ea", stroke: "#e2d4b4", text: "#2e2a24" },
];

function clampZoom(value: number): number {
  return Math.min(2, Math.max(0.5, Math.round(value * 100) / 100));
}

function wrapLabel(label: string, maxChars: number): string[] {
  const clean = label.replace(/\s+/g, " ").trim();
  if (!clean) return [""];
  if (clean.length <= maxChars) return [clean];
  const lines: string[] = [];
  for (let i = 0; i < clean.length && lines.length < 3; i += maxChars) {
    lines.push(clean.slice(i, i + maxChars));
  }
  if (clean.length > maxChars * 3 && lines.length === 3) {
    lines[2] = `${lines[2].slice(0, Math.max(1, maxChars - 1))}…`;
  }
  return lines;
}

function buildLayout(content: MindmapContent): MapLayout {
  const horizontalGap = 210;
  const verticalGap = 82;
  const paddingX = 40;
  const paddingY = 36;

  let leafCursor = 0;
  let idCounter = 0;
  const nodes: PositionedNode[] = [];
  const edges: Edge[] = [];

  const visit = (label: string, children: MindNode[] | undefined, depth: number): PositionedNode => {
    const id = `node-${idCounter}`;
    idCounter += 1;
    const isRoot = depth === 0;
    const lines = wrapLabel(label, isRoot ? 14 : 12);
    const longest = Math.max(...lines.map((line) => line.length));
    const width = Math.min(200, Math.max(isRoot ? 128 : 86, longest * (isRoot ? 15 : 13) + 24));
    const height = lines.length * 17 + 20;

    const childPositions = (children ?? []).map((child) =>
      visit(child.label, child.children, depth + 1),
    );

    let centerY: number;
    if (childPositions.length > 0) {
      centerY =
        (childPositions[0].y + childPositions[childPositions.length - 1].y) / 2;
    } else {
      centerY = paddingY + 36 + leafCursor * verticalGap;
      leafCursor += 1;
    }

    const x = paddingX + depth * horizontalGap;
    const positioned: PositionedNode = {
      id,
      label,
      depth,
      x,
      y: centerY,
      width,
      height,
      lines,
      isRoot,
    };
    nodes.push(positioned);
    for (const child of childPositions) {
      edges.push({ from: id, to: child.id });
    }
    return positioned;
  };

  visit(content.title, content.children, 0);

  const maxX = Math.max(...nodes.map((node) => node.x + node.width));
  const maxY = Math.max(...nodes.map((node) => node.y + node.height / 2));
  return {
    nodes,
    edges,
    width: Math.max(260, maxX + paddingX),
    height: Math.max(220, maxY + paddingY),
  };
}

export function MindmapView({ content }: { content: MindmapContent }) {
  const layout = useMemo(() => buildLayout(content), [content]);
  const [zoom, setZoom] = useState(1);
  const scrollRef = useRef<HTMLDivElement>(null);
  const nodeMap = useMemo(
    () => new Map(layout.nodes.map((node) => [node.id, node])),
    [layout.nodes],
  );

  useEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const handleWheel = (event: WheelEvent) => {
      if (!(event.ctrlKey || event.metaKey || event.altKey)) return;
      event.preventDefault();
      const delta = event.deltaY < 0 ? 0.12 : -0.12;
      setZoom((previous) => clampZoom(previous + delta));
    };
    element.addEventListener("wheel", handleWheel, { passive: false });
    return () => element.removeEventListener("wheel", handleWheel);
  }, []);

  return (
    <div className="space-y-3" data-mindmap-view="true">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-soft">
          思维导图共 <span className="font-semibold text-ink">{layout.nodes.length}</span> 个节点 ·
          支持按钮或 Ctrl/⌘ + 滚轮缩放
        </p>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setZoom((value) => clampZoom(value - 0.15))}
            disabled={zoom <= 0.5}
            aria-label="缩小"
            title="缩小"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-card text-ink transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomOut className="h-4 w-4" aria-hidden="true" />
          </button>
          <span
            className="min-w-[52px] rounded-lg bg-paper-deep px-2 py-1 text-center text-xs font-medium text-ink"
            data-mindmap-zoom-label="true"
          >
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            onClick={() => setZoom((value) => clampZoom(value + 0.15))}
            disabled={zoom >= 2}
            aria-label="放大"
            title="放大"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-card text-ink transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ZoomIn className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setZoom(1)}
            disabled={zoom === 1}
            aria-label="重置缩放"
            title="重置缩放"
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-line bg-card px-2.5 text-xs text-ink transition hover:border-accent/40 hover:text-accent disabled:cursor-not-allowed disabled:opacity-40"
          >
            <Maximize2 className="h-3.5 w-3.5" aria-hidden="true" />
            100%
          </button>
        </div>
      </div>

      <div
        ref={scrollRef}
        className="h-[460px] overflow-auto rounded-2xl border border-line bg-paper/40 p-2"
        data-mindmap-zoom={zoom.toFixed(2)}
      >
        <svg
          role="img"
          aria-label={`思维导图：${content.title}`}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          width={Math.round(layout.width * zoom)}
          height={Math.round(layout.height * zoom)}
          className="block"
          data-mindmap-svg="true"
        >
          {layout.edges.map((edge) => {
            const parent = nodeMap.get(edge.from);
            const child = nodeMap.get(edge.to);
            if (!parent || !child) return null;
            const x1 = parent.x + parent.width;
            const y1 = parent.y;
            const x2 = child.x;
            const y2 = child.y;
            const midX = (x1 + x2) / 2;
            return (
              <path
                key={`${edge.from}-${edge.to}`}
                d={`M ${x1} ${y1} C ${midX} ${y1}, ${midX} ${y2}, ${x2} ${y2}`}
                fill="none"
                stroke="#d8cbb5"
                strokeWidth="1.5"
                data-mindmap-edge="true"
              />
            );
          })}

          {layout.nodes.map((node) => {
            const palette = NODE_PALETTE[node.depth % NODE_PALETTE.length];
            const top = node.y - node.height / 2;
            const centerX = node.x + node.width / 2;
            const firstLineY = node.y - ((node.lines.length - 1) * 17) / 2;
            return (
              <g key={node.id} data-mindmap-node="true" data-depth={node.depth}>
                <title>{node.label}</title>
                <rect
                  x={node.x}
                  y={top}
                  width={node.width}
                  height={node.height}
                  rx={node.isRoot ? 14 : 10}
                  fill={palette.fill}
                  stroke={palette.stroke}
                  strokeWidth="1.2"
                />
                <text
                  x={centerX}
                  y={firstLineY}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize={node.isRoot ? 14 : 12}
                  fontWeight={node.isRoot ? 600 : 500}
                  fill={palette.text}
                >
                  {node.lines.map((line, lineIndex) => (
                    <tspan key={lineIndex} x={centerX} dy={lineIndex === 0 ? 0 : 17}>
                      {line}
                    </tspan>
                  ))}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
