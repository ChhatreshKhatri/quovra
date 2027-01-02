"use client";

import type { ReactNode } from "react";

function renderInline(text: string): ReactNode[] {
  // Matches **bold**, *italic*, `inline code`, or [label](https://...) — pure JSX, zero raw HTML
  const pattern = /(\*\*[^*]+\*\*|\*[^*\n]+\*|`[^`]+`|\[[^\]]+\]\(https?:\/\/[^\s)]+\))/g;
  const parts = text.split(pattern);

  return parts.map((part, i) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={i} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("*") && part.endsWith("*") && part.length > 2) {
      return (
        <em key={i} className="italic text-slate-800">
          {part.slice(1, -1)}
        </em>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={i}
          className="rounded bg-slate-200/70 px-1.5 py-0.5 font-mono text-[12px] text-slate-800"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    const linkMatch = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/);
    if (linkMatch) {
      return (
        <a
          key={i}
          href={linkMatch[2]}
          target="_blank"
          rel="noopener noreferrer"
          className="text-indigo-700 underline underline-offset-2 hover:text-indigo-900"
        >
          {linkMatch[1]}
        </a>
      );
    }
    return <span key={i}>{part}</span>;
  });
}

function renderBlock(block: string, keyPrefix: string): ReactNode[] {
  const lines = block.split("\n");
  const nodes: ReactNode[] = [];
  let listItems: ReactNode[] = [];
  let listType: "ul" | "ol" | null = null;

  const flushList = (idx: number) => {
    if (!listItems.length || !listType) return;
    if (listType === "ul") {
      nodes.push(
        <ul key={`${keyPrefix}-ul-${idx}`} className="my-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
          {listItems}
        </ul>
      );
    } else {
      nodes.push(
        <ol key={`${keyPrefix}-ol-${idx}`} className="my-2 list-decimal space-y-1 pl-5 text-sm leading-relaxed text-slate-700">
          {listItems}
        </ol>
      );
    }
    listItems = [];
    listType = null;
  };

  lines.forEach((rawLine, idx) => {
    const trimmed = rawLine.trim();
    if (!trimmed) {
      flushList(idx);
      return;
    }

    const headingMatch = trimmed.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      flushList(idx);
      const level = headingMatch[1].length;
      const content = renderInline(headingMatch[2]);
      const cls =
        level <= 2
          ? "mt-4 mb-1.5 text-base font-bold text-slate-950"
          : "mt-3.5 mb-1 text-sm font-bold text-slate-900";
      nodes.push(
        <h4 key={`${keyPrefix}-h-${idx}`} className={cls}>
          {content}
        </h4>
      );
      return;
    }

    // Standalone bold line treated as a subheading (e.g. **Key takeaways**)
    if (trimmed.startsWith("**") && trimmed.endsWith("**") && !trimmed.slice(2, -2).includes("**")) {
      flushList(idx);
      nodes.push(
        <h4
          key={`${keyPrefix}-bh-${idx}`}
          className="mt-3 mb-1 text-xs font-bold uppercase tracking-wide text-indigo-800"
        >
          {trimmed.slice(2, -2)}
        </h4>
      );
      return;
    }

    const quoteMatch = trimmed.match(/^>\s+(.+)$/);
    if (quoteMatch) {
      flushList(idx);
      nodes.push(
        <blockquote
          key={`${keyPrefix}-q-${idx}`}
          className="my-2 border-l-2 border-indigo-300 bg-indigo-50/40 px-3 py-1.5 text-sm italic text-slate-700"
        >
          {renderInline(quoteMatch[1])}
        </blockquote>
      );
      return;
    }

    const bulletMatch = trimmed.match(/^[-*•]\s+(.+)$/);
    if (bulletMatch) {
      if (listType !== "ul") flushList(idx);
      listType = "ul";
      listItems.push(<li key={`${keyPrefix}-li-${idx}`}>{renderInline(bulletMatch[1])}</li>);
      return;
    }

    const orderedMatch = trimmed.match(/^\d+\.\s+(.+)$/);
    if (orderedMatch) {
      if (listType !== "ol") flushList(idx);
      listType = "ol";
      listItems.push(<li key={`${keyPrefix}-oli-${idx}`}>{renderInline(orderedMatch[1])}</li>);
      return;
    }

    flushList(idx);
    nodes.push(
      <p key={`${keyPrefix}-p-${idx}`} className="my-1.5 text-sm leading-relaxed text-slate-700">
        {renderInline(trimmed)}
      </p>
    );
  });

  flushList(lines.length);
  return nodes;
}

export function MarkdownText({ content }: { content: string }) {
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-1">
      {parts.map((part, i) => {
        if (part.startsWith("```") && part.endsWith("```")) {
          const lines = part.slice(3, -3).split("\n");
          const firstLine = lines[0]?.trim() ?? "";
          const hasLang = /^[a-zA-Z0-9+#-]+$/.test(firstLine);
          const code = (hasLang ? lines.slice(1) : lines).join("\n").trim();
          return (
            <pre
              key={`code-${i}`}
              className="my-3 overflow-x-auto rounded-xl bg-slate-950 p-3.5 text-xs font-mono leading-relaxed text-slate-100"
            >
              <code>{code}</code>
            </pre>
          );
        }
        return <div key={`blk-${i}`}>{renderBlock(part, `blk-${i}`)}</div>;
      })}
    </div>
  );
}
