"use client";

import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Italic, List, ListOrdered, Redo2, Undo2 } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState, type ReactNode } from "react";
import { AgreementPaper, agreementTextStyle, isKeyHeading, keyLineStyle } from "@/components/signera/AgreementPaper";
import { Button } from "@/components/ui/button";
import type { FormatSpan } from "@/lib/crm/contracts/types";
import { cn } from "@/lib/utils";
import { editorDocument, readDocument } from "./rich-text";

export type EditorHandle = { focus: (offset?: number) => void; reveal: (offset: number) => void };
type Props = {
  text: string;
  format: FormatSpan[];
  expanded: boolean;
  fill?: boolean;
  header: ReactNode;
  invalid: boolean;
  onChange: (text: string, format: FormatSpan[]) => void;
};

const extensions = [StarterKit.configure({
  heading: { levels: [2] }, link: false, underline: false, strike: false, blockquote: false,
  code: false, codeBlock: false, horizontalRule: false, trailingNode: false,
})];

export const AgreementEditor = forwardRef<EditorHandle, Props>(function AgreementEditor(
  { text, format, expanded, fill, header, invalid, onChange }, ref,
) {
  const last = useRef({ text, format });
  const [initial] = useState(() => editorDocument(text, format));
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: initial,
    editorProps: {
      attributes: {
        id: "agreement-content", role: "textbox", "aria-label": "Avtalstext",
        "aria-multiline": "true", "aria-required": "true", "aria-describedby": "content-hint content-error",
        class: cn(agreementTextStyle, "min-h-36 outline-none [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6"),
      },
      decorations({ doc }) {
        const lines: Decoration[] = [];
        let highlight = false;
        doc.forEach((node, pos) => {
          if (highlight && node.type.name === "paragraph" && node.textContent.trim()) {
            lines.push(Decoration.node(pos, pos + node.nodeSize, { class: keyLineStyle, "data-agreement-key": "" }));
          }
          highlight = node.type.name === "heading" && isKeyHeading(node.textContent);
        });
        return DecorationSet.create(doc, lines);
      },
    },
    onUpdate({ editor }) {
      const next = readDocument(editor.getJSON());
      last.current = next;
      onChange(next.text, next.format);
    },
  });
  useEffect(() => {
    if (!editor || (text === last.current.text && format === last.current.format)) return;
    // Keep unrelated edits undoable. Undo in the editor must never roll back
    // a later change made in a form control.
    last.current = { text, format };
    const { doc, tr } = editor.state;
    const next = editor.schema.nodeFromJSON(editorDocument(text, format));
    const from = doc.content.findDiffStart(next.content);
    const end = doc.content.findDiffEnd(next.content);
    if (from === null || !end) return;
    const overlap = Math.max(0, from - Math.min(end.a, end.b));
    tr.replaceRange(from, end.a + overlap, next.slice(from, end.b + overlap));
    if (!tr.doc.eq(next)) {
      editor.chain().setMeta("addToHistory", false).setContent(next, { emitUpdate: false }).run();
      return;
    }
    editor.view.dispatch(tr.setMeta("addToHistory", false).setMeta("preventUpdate", true));
  }, [text, format, editor]);
  useEffect(() => {
    editor?.view.dom.setAttribute("aria-invalid", String(invalid));
  }, [invalid, editor]);
  useImperativeHandle(ref, () => ({
    reveal(offset) {
      // Scroll just the paper when the matching form field gets focus.
      // Keep mobile's single column and the user's caret untouched.
      if (!editor || !window.matchMedia?.("(min-width: 1024px)").matches) return;
      const line = text.slice(0, offset).split("\n").length - 1;
      editor.view.dom.querySelectorAll("p, h2")[line]?.scrollIntoView?.({ block: "nearest" });
    },
    focus(offset) {
      if (!editor) return;
      editor.view.dom.focus();
      if (offset !== undefined) {
        const line = text.slice(0, offset).split("\n").length - 1;
        let current = 0;
        editor.state.doc.descendants((node, pos) => {
          if (!node.isTextblock) return;
          const pieces = node.textBetween(0, node.content.size, "", "\n").split("\n");
          let from = pos + 1;
          for (const piece of pieces) {
            if (current++ === line) editor.commands.setTextSelection({ from, to: from + piece.length });
            from += piece.length + 1;
          }
          return false;
        });
      }
      editor.view.dom.scrollIntoView?.({ block: "center" });
      if (offset !== undefined) editor.commands.scrollIntoView();
    },
  }), [editor, text]);

  return <div className={cn("flex min-w-0 flex-col overflow-hidden rounded-lg bg-muted/40",
    fill ? "h-[68dvh] lg:h-auto lg:min-h-0 lg:flex-1" : expanded ? "h-[75dvh]" : "h-[55dvh]")}>
    <div role="group" aria-label="Formatera avtalstext" className="flex min-h-11 flex-wrap items-center gap-0.5 pb-1">
      {editor && <Formatting editor={editor} />}
    </div>
    <div className="min-h-0 flex-1 overflow-y-auto rounded-2xl [--font-montserrat:var(--agreement-headings)] [font-family:var(--agreement-body)] focus-within:ring-1 focus-within:ring-ring">
      <AgreementPaper header={header}>
        <EditorContent editor={editor} />
      </AgreementPaper>
    </div>
  </div>;
});

function Formatting({ editor }: { editor: Editor }) {
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      heading: e.isActive("heading"), bold: e.isActive("bold"), italic: e.isActive("italic"),
      list: e.isActive("bulletList"), numbered: e.isActive("orderedList"),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  return (
    <>
      {([
        ["Rubrik", Heading2, state.heading, () => editor.chain().focus().toggleHeading({ level: 2 }).run()],
        ["Fetstil", Bold, state.bold, () => editor.chain().focus().toggleBold().run()],
        ["Kursiv", Italic, state.italic, () => editor.chain().focus().toggleItalic().run()],
        ["Punktlista", List, state.list, () => editor.chain().focus().toggleBulletList().run()],
        ["Numrerad lista", ListOrdered, state.numbered, () => editor.chain().focus().toggleOrderedList().run()],
        ["Ångra", Undo2, undefined, () => editor.chain().focus().undo().run(), !state.undo],
        ["Gör om", Redo2, undefined, () => editor.chain().focus().redo().run(), !state.redo],
      ] as const).map(([label, Icon, pressed, run, disabled]) =>
        <Button type="button" key={label} size="icon" className="size-8 sm:size-9" variant={pressed ? "default" : "ghost"}
          aria-label={label} title={label} aria-pressed={pressed} disabled={disabled}
          onMouseDown={e => e.preventDefault()} onClick={run}><Icon /></Button>)}
    </>
  );
}
