"use client";

import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Bold, Heading2, Italic, List, ListOrdered, Redo2, Undo2 } from "lucide-react";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import type { FormatSpan } from "@/lib/crm/contracts/types";
import { editorDocument, readDocument } from "./rich-text";

export type EditorHandle = { focus: (offset?: number) => void };
type Props = {
  text: string;
  format: FormatSpan[];
  expanded: boolean;
  invalid: boolean;
  onChange: (text: string, format: FormatSpan[]) => void;
};

const extensions = [StarterKit.configure({
  heading: { levels: [2] }, link: false, underline: false, strike: false, blockquote: false,
  code: false, codeBlock: false, horizontalRule: false, trailingNode: false,
})];

export const AgreementEditor = forwardRef<EditorHandle, Props>(function AgreementEditor(
  { text, format, expanded, invalid, onChange }, ref,
) {
  const last = useRef({ text, format });
  const [initial] = useState(() => editorDocument(text, format));
  const editor = useEditor({
    immediatelyRender: false,
    extensions,
    content: initial,
    editorProps: { attributes: {
      id: "agreement-content", role: "textbox", "aria-label": "Avtalstext",
      "aria-multiline": "true", "aria-required": "true", "aria-describedby": "content-hint content-error",
      class: "h-full overflow-y-auto whitespace-pre-wrap p-4 text-base leading-7 outline-none [overflow-wrap:anywhere] [&_h2]:text-lg [&_h2]:font-semibold [&_ul]:list-disc [&_ol]:list-decimal [&_ul]:pl-6 [&_ol]:pl-6",
    } },
    onUpdate({ editor }) {
      const next = readDocument(editor.getJSON());
      last.current = next;
      onChange(next.text, next.format);
    },
  });
  const state = useEditorState({
    editor,
    selector: ({ editor: e }) => e && ({
      heading: e.isActive("heading"), bold: e.isActive("bold"), italic: e.isActive("italic"),
      list: e.isActive("bulletList"), numbered: e.isActive("orderedList"),
      undo: e.can().undo(), redo: e.can().redo(),
    }),
  });
  useEffect(() => {
    if (!editor || (text === last.current.text && format === last.current.format)) return;
    // Changes via the field controls must not move the cursor on every keystroke.
    last.current = { text, format };
    editor.commands.setContent(editorDocument(text, format), { emitUpdate: false });
  }, [text, format, editor]);
  useEffect(() => {
    editor?.view.dom.setAttribute("aria-invalid", String(invalid));
  }, [invalid, editor]);
  useImperativeHandle(ref, () => ({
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

  return <div className="min-w-0 overflow-hidden rounded-lg border border-input bg-background focus-within:ring-2 focus-within:ring-ring">
    <div role="group" aria-label="Formatera avtalstext" className="flex flex-wrap items-center gap-0.5 border-b bg-muted/40 p-1">
      {editor && state && ([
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
    </div>
    <EditorContent editor={editor} className={expanded ? "h-[60dvh]" : "h-64"} />
  </div>;
});
