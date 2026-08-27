/**
 * A deliberately tiny inline markup dialect, shared by the website and the
 * LaTeX generator so a single string in cv.json produces both.
 *
 *   **bold**            -> <strong>          / \textbf{}
 *   *italic*            -> <em>              / \textit{}
 *   [label](https://x)  -> <a href>          / \href{}{}
 *
 * Anything else is literal text and gets escaped for the target format. This
 * matters most for LaTeX: an unescaped "&" or "%" from the editor would
 * otherwise break the build of a document a visitor is about to download.
 */

export type MarkupNode =
  | { type: "text"; value: string }
  | { type: "bold"; children: MarkupNode[] }
  | { type: "italic"; children: MarkupNode[] }
  | { type: "link"; label: string; url: string };

// Ordered: bold must be tried before italic so "**x**" isn't read as "*" + "*x*".
const TOKEN_SOURCE =
  /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([\s\S]+?)\*\*|\*([^*\n]+?)\*/
    .source;

export function parseMarkup(input: string): MarkupNode[] {
  const nodes: MarkupNode[] = [];
  let last = 0;
  let match: RegExpExecArray | null;

  // A fresh regex per call: this function recurses into bold/italic bodies,
  // and a shared /g regex would have its lastIndex reset by the inner call,
  // restarting the outer scan forever.
  const token = new RegExp(TOKEN_SOURCE, "g");

  while ((match = token.exec(input)) !== null) {
    if (match.index > last) {
      nodes.push({ type: "text", value: input.slice(last, match.index) });
    }

    const [, linkLabel, linkUrl, bold, italic] = match;
    if (linkUrl !== undefined) {
      nodes.push({ type: "link", label: linkLabel, url: linkUrl });
    } else if (bold !== undefined) {
      nodes.push({ type: "bold", children: parseMarkup(bold) });
    } else if (italic !== undefined) {
      nodes.push({ type: "italic", children: parseMarkup(italic) });
    }

    last = match.index + match[0].length;
  }

  if (last < input.length) {
    nodes.push({ type: "text", value: input.slice(last) });
  }
  return nodes;
}

/**
 * Single-pass character escape. Done as one pass rather than chained replaces
 * because the replacements themselves contain braces and backslashes, which a
 * later pass would escape a second time.
 */
const LATEX_ESCAPES: Record<string, string> = {
  "\\": "\\textbackslash{}",
  "{": "\\{",
  "}": "\\}",
  $: "\\$",
  "&": "\\&",
  "#": "\\#",
  _: "\\_",
  "%": "\\%",
  "~": "\\textasciitilde{}",
  "^": "\\textasciicircum{}",
};

export function escapeLatex(text: string): string {
  return text.replace(/[\\{}$&#_%~^]/g, (c) => LATEX_ESCAPES[c]);
}

/**
 * URLs live inside \href's first argument, which hyperref treats almost
 * verbatim — only the characters that would end the argument or start a
 * comment/macro need escaping. Escaping the full set would corrupt the link.
 */
export function escapeLatexUrl(url: string): string {
  return url.replace(/[\\{}%#]/g, (c) => "\\" + c);
}

export function markupToLatex(input: string): string {
  return renderLatexNodes(parseMarkup(input));
}

function renderLatexNodes(nodes: MarkupNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
          return escapeLatex(node.value);
        case "bold":
          return `\\textbf{${renderLatexNodes(node.children)}}`;
        case "italic":
          return `\\textit{${renderLatexNodes(node.children)}}`;
        case "link":
          return `\\href{${escapeLatexUrl(node.url)}}{${escapeLatex(node.label)}}`;
      }
    })
    .join("");
}

/** Strips markup down to readable plain text, for <title>/meta descriptions. */
export function markupToPlain(input: string): string {
  return renderPlainNodes(parseMarkup(input));
}

function renderPlainNodes(nodes: MarkupNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
          return node.value;
        case "bold":
        case "italic":
          return renderPlainNodes(node.children);
        case "link":
          return node.label;
      }
    })
    .join("");
}
