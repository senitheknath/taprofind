import { Input } from "@/components/ui/input";
import { useEffect, useState } from "react";
import { Blockquote } from "@tiptap/extension-blockquote";
import Link from "@tiptap/extension-link";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import {
  Bold,
  Info,
  Italic,
  Link2,
  List,
  ListOrdered,
  Unlink,
} from "lucide-react";
import { isSafeUrl } from "@shared/index";
import { useApp } from "@/contexts/appContextStore";
import {
  markdownToEditorHtml,
  tiptapJsonToMarkdown,
  type TipTapNodeLike,
} from "@/utils/markdownCodec";

const CalloutBlockquote = Blockquote.extend({
  addAttributes() {
    return {
      callout: {
        default: null,
        parseHTML: (element) => element.getAttribute("data-callout") === "info" ? "info" : null,
        renderHTML: (attributes) => attributes.callout === "info" ? { "data-callout": "info" } : {},
      },
    };
  },
});

interface RichTextFieldProps {
  value: string;
  onChange: (markdown: string) => void;
  placeholder?: string;
  ariaLabel?: string;
  lang?: string;
}

export function RichTextField({
  value,
  onChange,
  placeholder,
  ariaLabel,
  lang,
}: RichTextFieldProps) {
  const { t } = useApp();
  const resolvedPlaceholder = placeholder ?? t("editor.richPlaceholder");
  const resolvedAriaLabel = ariaLabel ?? t("editor.stepInstructions");
  const [linkPromptOpen, setLinkPromptOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [lastEmitted, setLastEmitted] = useState(value);

  const editor = useEditor({
    extensions: [
      StarterKit.configure({
        heading: false,
        code: false,
        codeBlock: false,
        horizontalRule: false,
        strike: false,
        blockquote: false,
      }),
      CalloutBlockquote,
      Link.configure({
        openOnClick: false,
        autolink: false,
        HTMLAttributes: {
          rel: "noopener noreferrer",
          target: "_blank",
        },
        validate: (href) => isSafeUrl(href),
      }),
    ],
    content: markdownToEditorHtml(value),
    editorProps: {
      attributes: {
        "aria-label": resolvedAriaLabel,
        "data-placeholder": resolvedPlaceholder,
        ...(lang ? { lang } : {}),
      },
    },
    onUpdate: ({ editor: ed }) => {
      const md = tiptapJsonToMarkdown(ed.getJSON() as TipTapNodeLike);
      setLastEmitted(md);
      onChange(md);
    },
  });

  // Sync external value changes (e.g., switching language tab or template load)
  useEffect(() => {
    if (!editor) return;
    if (value !== lastEmitted) {
      setLastEmitted(value);
      editor.commands.setContent(markdownToEditorHtml(value), false);
    }
  }, [value, lastEmitted, editor]);

  if (!editor) return null;

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!trimmed) {
      editor.chain().focus().unsetLink().run();
      setLinkPromptOpen(false);
      return;
    }
    if (!isSafeUrl(trimmed)) {
      return;
    }
    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({ href: trimmed })
      .run();
    setLinkUrl("");
    setLinkPromptOpen(false);
  };

  const toggleInfoCallout = () => {
    if (editor.isActive("blockquote", { callout: "info" })) {
      editor.chain().focus().unsetBlockquote().run();
    } else {
      editor
        .chain()
        .focus()
        .setBlockquote()
        .updateAttributes("blockquote", { callout: "info" })
        .run();
    }
  };

  const btnCls = (active: boolean) =>
    `inline-flex items-center gap-1 rounded-[8px] px-2 py-1 text-xs font-medium transition-colors cursor-pointer ${
      active
        ? "bg-[var(--color-action-primary)] text-[var(--color-on-primary)]"
        : "text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-surface-subtle)] hover:text-[var(--color-text-primary)]"
    }`;

  return (
    <div className="tiptap-editor overflow-hidden rounded-[12px] border border-[var(--color-border-control)] focus-within:border-[var(--color-focus)] bg-[var(--color-bg-surface)]">
      <div
        className="flex flex-wrap items-center gap-1 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-2 py-1.5"
        role="toolbar"
        aria-label={t("editor.formattingToolbar")}
      >
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          className={btnCls(editor.isActive("bold"))}
          aria-label={t("editor.bold")}
          aria-pressed={editor.isActive("bold")}
        >
          <Bold size={16} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          className={btnCls(editor.isActive("italic"))}
          aria-label={t("editor.italic")}
          aria-pressed={editor.isActive("italic")}
        >
          <Italic size={16} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          className={btnCls(editor.isActive("bulletList"))}
          aria-label={t("editor.bulletList")}
          aria-pressed={editor.isActive("bulletList")}
        >
          <List size={16} strokeWidth={1.75} />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          className={btnCls(editor.isActive("orderedList"))}
          aria-label={t("editor.numberedList")}
          aria-pressed={editor.isActive("orderedList")}
        >
          <ListOrdered size={16} strokeWidth={1.75} />
        </button>

        <span className="mx-1 h-4 w-px bg-[var(--color-border-subtle)]" />

        <button
          type="button"
          onClick={() => {
            const currentHref = editor.getAttributes("link").href as
              string | undefined;
            setLinkUrl(currentHref || "https://");
            setLinkPromptOpen((prev) => !prev);
          }}
          className={btnCls(editor.isActive("link"))}
          aria-label={t("editor.addLink")}
          aria-pressed={editor.isActive("link")}
        >
          <Link2 size={16} strokeWidth={1.75} />
        </button>
        {editor.isActive("link") && (
          <button
            type="button"
            onClick={() => editor.chain().focus().unsetLink().run()}
            className={btnCls(false)}
            aria-label={t("editor.removeLink")}
          >
            <Unlink size={16} strokeWidth={1.75} />
          </button>
        )}

        <span className="mx-1 h-4 w-px bg-[var(--color-border-subtle)]" />

        <button
          type="button"
          onClick={toggleInfoCallout}
          className={btnCls(editor.isActive("blockquote", { callout: "info" }))}
          aria-label={t("editor.infoCallout")}
        >
          <Info size={16} strokeWidth={1.75} />
          <span>{t("editor.infoCallout")}</span>
        </button>
      </div>

      {linkPromptOpen && (
        <div className="space-y-1 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-surface-subtle)] px-3 py-2">
          <div className="flex flex-wrap items-center gap-2">
            <Input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://gov.lk"
              aria-label={t("fields.link")}
              aria-invalid={
                Boolean(linkUrl.trim()) && !isSafeUrl(linkUrl.trim())
              }
              className="flex-1 rounded-[8px] border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs"
            />
            <button
              type="button"
              onClick={applyLink}
              disabled={Boolean(linkUrl.trim()) && !isSafeUrl(linkUrl.trim())}
              className="rounded-[8px] bg-[var(--color-action-primary)] px-2.5 py-1 text-xs font-semibold text-[var(--color-on-primary)] disabled:opacity-50 cursor-pointer"
            >
              {t("actions.apply")}
            </button>
            <button
              type="button"
              onClick={() => setLinkPromptOpen(false)}
              className="text-xs text-[var(--color-text-secondary)] cursor-pointer"
            >
              {t("actions.cancel")}
            </button>
          </div>
          {Boolean(linkUrl.trim()) && !isSafeUrl(linkUrl.trim()) && (
            <p className="text-[11px] font-medium text-[var(--color-semantic-danger)]">
              Enter a valid http://, https://, mailto:, or tel: URL.
            </p>
          )}
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
}
