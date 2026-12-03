"use client";

import ReactMarkdown, { type Components, type Options } from "react-markdown";
import rehypeKatex from "rehype-katex";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { textAttrs } from "@/components/script-lang";

type Node = { type: string; value?: string; children?: Node[]; data?: Record<string, unknown> };

const CITATION = /\s?\[S(\d+)\]/g;
const SKIP = new Set(["code", "inlineCode", "math", "inlineMath"]);

/** Turns "[S2]" in the answer into a small superscript "[2]" (so the answer reads cleanly, like a footnote). */
function remarkCitations() {
  return (tree: unknown) => {
    const walk = (node: Node) => {
      if (!node.children || SKIP.has(node.type)) return;
      node.children = node.children.flatMap((child): Node[] => {
        if (child.type !== "text" || !child.value || !CITATION.test(child.value)) {
          walk(child);
          return [child];
        }
        CITATION.lastIndex = 0;
        const parts: Node[] = [];
        let last = 0;
        for (const m of child.value.matchAll(CITATION)) {
          if (m.index > last) parts.push({ type: "text", value: child.value.slice(last, m.index) });
          parts.push({
            type: "citation",
            data: { hName: "sup", hProperties: { className: "ms-0.5 font-sans text-xs font-medium text-primary", "aria-label": `source ${m[1]}` } },
            children: [{ type: "text", value: `[${m[1]}]` }],
          });
          last = m.index + m[0].length;
        }
        if (last < child.value.length) parts.push({ type: "text", value: child.value.slice(last) });
        return parts;
      });
    };
    walk(tree as Node);
  };
}

const REMARK_PLUGINS: NonNullable<Options["remarkPlugins"]> = [remarkGfm, remarkMath, remarkCitations];
const REHYPE_PLUGINS: NonNullable<Options["rehypePlugins"]> = [rehypeKatex];

// Headings inside an answer are styled text, not real headings, so they never break the page's heading order.
const heading = ({ children }: { children?: React.ReactNode }) => <p className="mt-4 mb-1 font-semibold first:mt-0">{children}</p>;

const COMPONENTS: Components = {
  p: ({ children }) => <p className="my-3 first:mt-0 last:mb-0">{children}</p>,
  h1: heading,
  h2: heading,
  h3: heading,
  h4: heading,
  ul: ({ children }) => <ul className="my-3 list-disc space-y-1.5 ps-6 marker:text-primary">{children}</ul>,
  ol: ({ children }) => <ol className="my-3 list-decimal space-y-1.5 ps-6 marker:font-medium marker:text-primary">{children}</ol>,
  strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
  blockquote: ({ children }) => <blockquote className="my-3 border-s-4 border-primary/40 ps-4 text-muted-foreground">{children}</blockquote>,
  a: ({ href, children }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-4">
      {children}
    </a>
  ),
  code: ({ className, children }) =>
    className ? (
      <code className={className}>{children}</code>
    ) : (
      <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.9em]">{children}</code>
    ),
  pre: ({ children }) => <pre className="my-3 overflow-x-auto rounded-xl border bg-muted p-3 font-mono text-sm" dir="ltr">{children}</pre>,
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto rounded-xl border">
      <table className="w-full border-collapse text-sm">{children}</table>
    </div>
  ),
  th: ({ children }) => <th className="border-b bg-muted px-3 py-2 text-start font-medium">{children}</th>,
  td: ({ children }) => <td className="border-b px-3 py-2 last:border-b-0">{children}</td>,
};

/** Renders an answer as Markdown with KaTeX formulas. Loaded lazily, so phones only download it when needed. */
export default function AnswerMarkdown({ text }: { text: string }) {
  return (
    <div {...textAttrs(text)} className="text-base leading-7 sm:text-[1.0625rem] sm:leading-8">
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} rehypePlugins={REHYPE_PLUGINS} components={COMPONENTS}>
        {text}
      </ReactMarkdown>
    </div>
  );
}
