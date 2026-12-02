import { AlignCenter, AlignLeft, AlignRight, Bold, Heading1, Heading2, Heading3, Highlighter, Italic } from "lucide-react";
import React from "react";
import { Toggle } from "./ui/toggle";
import { Editor } from "@tiptap/react";

const RichtextMenubar = ({ editor } : { editor: Editor | null }) => {
    if(!editor) {
        return null
    }

    const Options = [
        {
            icon: <Heading1 className="size-4"/>,
            onClick: () => editor.chain().focus().toggleHeading({ level: 1}).run(),
            preesed: editor.isActive("heading", { level: 1 }),
        },
        {
            icon: <Heading2 className="size-4"/>,
            onClick: () => editor.chain().focus().toggleHeading({ level: 2}).run(),
            preesed: editor.isActive("heading", { level: 2 }),
        },
        {
            icon: <Heading3 className="size-4"/>,
            onClick: () => editor.chain().focus().toggleHeading({ level: 3}).run(),
            preesed: editor.isActive("heading", { level: 3 }),
        },
        {
            icon: <Bold className="size-4"/>,
            onClick: () => editor.chain().focus().toggleBold().run(),
            preesed: editor.isActive("bold"),
        },
        {
            icon: <Italic className="size-4"/>,
            onClick: () => editor.chain().focus().toggleItalic().run(),
            preesed: editor.isActive("italic"),
        },
        {
            icon: <AlignLeft className="size-4"/>,
            onClick: () => editor.chain().focus().setTextAlign("left").run(),
            preesed: editor.isActive({ textAlign: "left" }),
        },
        {
            icon: <AlignRight className="size-4"/>,
            onClick: () => editor.chain().focus().setTextAlign("right").run(),
            preesed: editor.isActive({ textAlign: "right" }),
        },
        {
            icon: <AlignCenter className="size-4"/>,
            onClick: () => editor.chain().focus().setTextAlign("center").run(),
            preesed: editor.isActive({ textAlign: "center" }), 
        },
    ]



  return (
    <div className="border rounded-md p-1 mb-1 bg-slate-50 space-x-2 z-50 dark:bg-accent">
        {Options.map((option, index) => (
            <Toggle key={index} pressed={option.preesed} onPressedChange={option.onClick}>
                {option.icon}
            </Toggle>
        ))}
    </div>
  );
};

export default RichtextMenubar;
