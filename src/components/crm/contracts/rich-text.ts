import type { JSONContent } from "@tiptap/react";
import { formatFlags, validFormatSpan, type FormatSpan } from "@/lib/crm/contracts/types";

// Only text and formatting offsets cross the API boundary. Each list marker
// belongs to the text itself so a plain-text copy keeps the same meaning.
export function editorDocument(text: string, format: FormatSpan[]): JSONContent {
  const flags = formatFlags(text, format);
  const content: JSONContent[] = [];
  let start = 0;
  for (const line of text.split("\n")) {
    const end = start + line.length;
    const heading = !!(flags[start] & 4);
    const marker = /^(?:•|[1-9]\d{0,7}\.) /.exec(line)?.[0];
    const list = marker && !heading && !flags.subarray(start, start + marker.length).some(Boolean)
      ? marker === "• " ? "bulletList" : "orderedList" : undefined;
    const children: JSONContent[] = [];
    let pos = start + (list ? marker!.length : 0);
    while (pos < end) {
      const from = pos;
      const style = flags[from];
      while (pos < end && flags[pos] === style) pos++;
      const marks = [];
      if (style & 1) marks.push({ type: "bold" });
      if (style & 2) marks.push({ type: "italic" });
      children.push({ type: "text", text: text.slice(from, pos), marks });
    }
    const block: JSONContent = heading
      ? { type: "heading", attrs: { level: 2 }, content: children }
      : { type: "paragraph", content: children };
    if (list) {
      const previous = content.at(-1);
      const number = parseInt(marker!, 10);
      if (previous?.type !== list || (list === "orderedList" && previous.attrs?.start + previous.content!.length !== number)) {
        content.push({ type: list, attrs: list === "orderedList" ? { start: number } : undefined, content: [] });
      }
      content.at(-1)!.content!.push({ type: "listItem", content: [block] });
    } else content.push(block);
    start = end + 1;
  }
  return { type: "doc", content };
}

export function readDocument(doc: JSONContent) {
  const lines: string[] = [];
  const format: FormatSpan[] = [];
  let length = 0;
  function visit(node: JSONContent, prefix = "") {
    if (node.type === "paragraph" || node.type === "heading") {
      let line = prefix;
      for (const child of node.content ?? []) {
        const from = length + line.length;
        line += child.type === "hardBreak" ? "\n" : child.text ?? "";
        for (const { type } of child.marks ?? []) {
          if (type === "bold" || type === "italic") format.push({ kind: type, from, to: length + line.length });
        }
      }
      if (node.type === "heading") {
        for (const part of line.matchAll(/[^\n\r\u2028\u2029]+/g)) {
          const from = length + part.index;
          format.push({ kind: "heading", from, to: from + part[0].length });
        }
      }
      lines.push(line);
      length += line.length + 1;
      return;
    }
    node.content?.forEach((item, index) => {
      if (node.type === "bulletList") visit(item, "• ");
      else if (node.type === "orderedList") visit(item, (Number(node.attrs?.start ?? 1) + index) + ". ");
      else visit(item, index === 0 ? prefix : "");
    });
  }
  visit(doc);
  return { text: lines.join("\n"), format };
}

export function clauseHeadings(text: string): FormatSpan[] {
  return Array.from(text.matchAll(/(?:^|\n\n)([^\n]+)(?=\n)/g), match => {
    const to = match.index + match[0].length;
    return { kind: "heading", from: to - match[1].length, to };
  });
}

export function changedRange(before: string, after: string) {
  let start = 0;
  while (start < before.length && before[start] === after[start]) start++;
  const delta = after.length - before.length;
  let end = before.length;
  while (end > start && end + delta > start && before[end - 1] === after[end + delta - 1]) end--;
  return { start, end, delta };
}

// A field control changes one continuous part of the text at a time.
export function adjustFormat(before: string, after: string, format: FormatSpan[]): FormatSpan[] {
  if (before === after || !format.length) return format;
  const { start, end, delta } = changedRange(before, after);
  return format.map(span => {
    if (span.to <= start) return span;
    const from = span.from >= end ? span.from + delta : Math.min(start, span.from);
    const to = span.to >= end ? span.to + delta : start + (end - start + delta);
    return { ...span, from, to };
  }).filter(span => validFormatSpan(after, span));
}
