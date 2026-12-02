"use client";
import { useEditor, EditorContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import RichtextMenubar from "./RichtextMenubar";
import TextAlign from '@tiptap/extension-text-align';

type Props = {
  value: string;
  onChange: (val: string) => void;
};

export function RichTextEditor({ value, onChange }: Props) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
    ],
    content: value,
    editorProps: {
      attributes: {
        class:
          "min-h-[200px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm",
      },
    },
    onUpdate: ({ editor }) => {
      onChange(editor.getHTML());
    },

    immediatelyRender: false,
  });

  return (
    <div className="border rounded-lg p-2 min-h-[150px]">
      <RichtextMenubar editor={editor} />
      <EditorContent editor={editor} className="" />
    </div>
  );
}
