import { Fragment, type ReactNode } from "react";
import { parseMarkup, type MarkupNode } from "@/lib/markup";

/**
 * Renders the shared cv.json markup dialect to HTML. The LaTeX half of this
 * lives in lib/markup.ts, so both outputs come from one parse of one string.
 */
export function Markup({ text }: { text: string }) {
  return <>{renderNodes(parseMarkup(text))}</>;
}

function renderNodes(nodes: MarkupNode[]): ReactNode {
  return nodes.map((node, index) => {
    switch (node.type) {
      case "text":
        return <Fragment key={index}>{node.value}</Fragment>;
      case "bold":
        return <strong key={index}>{renderNodes(node.children)}</strong>;
      case "italic":
        return <em key={index}>{renderNodes(node.children)}</em>;
      case "link":
        return (
          <a
            key={index}
            href={node.url}
            target={node.url.startsWith("http") ? "_blank" : undefined}
            rel={node.url.startsWith("http") ? "noopener noreferrer" : undefined}
          >
            {node.label}
          </a>
        );
    }
  });
}
