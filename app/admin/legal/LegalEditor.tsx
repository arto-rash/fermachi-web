"use client";

import { EditorContent, type Editor, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import type { LegalDoc, LegalSlug } from "@/lib/api-types";
import { saveLegalAction } from "./actions";

type Loc = "az" | "en" | "ru";
const SLUGS: LegalSlug[] = ["terms", "privacy"];
const LOCS: Loc[] = ["az", "en", "ru"];
type Entry = { title: string; body: string };
type Store = Record<LegalSlug, Record<Loc, Entry>>;

function buildStore(docs: LegalDoc[]): Store {
  const blank = (): Entry => ({ title: "", body: "" });
  const store: Store = {
    terms: { az: blank(), en: blank(), ru: blank() },
    privacy: { az: blank(), en: blank(), ru: blank() },
  };
  for (const d of docs) {
    if (store[d.slug] && (LOCS as string[]).includes(d.locale)) {
      store[d.slug][d.locale as Loc] = { title: d.title, body: d.body };
    }
  }
  return store;
}

export function LegalEditor({ docs }: { docs: LegalDoc[] }) {
  const t = useT();
  const router = useRouter();
  const [store, setStore] = useState<Store>(() => buildStore(docs));
  const [savedJson, setSavedJson] = useState<string>(() => JSON.stringify(buildStore(docs)));
  const [slug, setSlug] = useState<LegalSlug>("terms");
  const [loc, setLoc] = useState<Loc>("az");
  const [pending, start] = useTransition();
  const [status, setStatus] = useState<"idle" | "saved" | "error">("idle");

  // Keep the active slug/locale reachable from the editor's onUpdate callback.
  const active = useRef({ slug, loc });
  useEffect(() => {
    active.current = { slug, loc };
  }, [slug, loc]);

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        link: {
          openOnClick: false,
          HTMLAttributes: { rel: "noopener noreferrer nofollow", target: "_blank" },
        },
      }),
    ],
    content: store[slug][loc].body,
    onUpdate: ({ editor }) => {
      const a = active.current;
      const html = editor.getHTML();
      setStore((prev) => ({ ...prev, [a.slug]: { ...prev[a.slug], [a.loc]: { ...prev[a.slug][a.loc], body: html } } }));
      setStatus("idle");
    },
  });

  // Load the matching body whenever the active document / locale changes.
  useEffect(() => {
    editor?.commands.setContent(store[slug][loc].body, { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug, loc, editor]);

  const entry = store[slug][loc];
  const dirty = JSON.stringify(store) !== savedJson;

  function setTitle(v: string) {
    setStore((prev) => ({ ...prev, [slug]: { ...prev[slug], [loc]: { ...prev[slug][loc], title: v } } }));
    setStatus("idle");
  }

  function save() {
    start(async () => {
      const snapshot = JSON.stringify(store);
      const r = await saveLegalAction(slug, store[slug]);
      if (r.ok) {
        setSavedJson(snapshot);
        setStatus("saved");
        router.refresh();
      } else {
        setStatus("error");
        alert(r.message);
      }
    });
  }

  function editLink() {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("URL", prev ?? "https://");
    if (url === null) return;
    if (url === "") editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs items={SLUGS.map((s) => ({ key: s, label: t.legal[s] }))} value={slug} onChange={(v) => setSlug(v as LegalSlug)} />
        <span className="text-[var(--muted)]">·</span>
        <Tabs items={LOCS.map((l) => ({ key: l, label: l.toUpperCase() }))} value={loc} onChange={(v) => setLoc(v as Loc)} small />
        <div className="ml-auto flex items-center gap-3">
          {dirty && <span className="text-xs text-amber-600">{t.admin.legal.unsaved}</span>}
          {status === "saved" && !dirty && <span className="text-xs text-green-600">{t.admin.legal.saved}</span>}
          <button
            type="button"
            onClick={save}
            disabled={pending || !dirty}
            className="px-4 py-2 rounded-lg bg-[#1f6b3a] text-white text-sm font-medium disabled:opacity-50"
          >
            {pending ? t.admin.legal.saving : t.admin.legal.save}
          </button>
        </div>
      </div>

      <div>
        <label className="text-xs text-[var(--muted)] uppercase tracking-wide">{t.admin.legal.titleLabel}</label>
        <input
          value={entry.title}
          onChange={(e) => setTitle(e.target.value)}
          className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-white text-[15px]"
        />
      </div>

      <div>
        <label className="text-xs text-[var(--muted)] uppercase tracking-wide">{t.admin.legal.bodyLabel}</label>
        <div className="mt-1 rounded-lg border border-[var(--border)] bg-white overflow-hidden focus-within:ring-2 focus-within:ring-[#1f6b3a]/30">
          <Toolbar editor={editor} onLink={editLink} />
          <div className="px-4 py-3 text-[15px] leading-relaxed [&_.ProseMirror]:min-h-[300px] [&_.ProseMirror]:outline-none [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_a]:text-[#1f6b3a] [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--border)] [&_blockquote]:pl-4 [&_blockquote]:italic">
            <EditorContent editor={editor} />
          </div>
        </div>
      </div>
    </div>
  );
}

function Tabs({
  items,
  value,
  onChange,
  small,
}: {
  items: { key: string; label: string }[];
  value: string;
  onChange: (v: string) => void;
  small?: boolean;
}) {
  return (
    <div className="inline-flex rounded-lg border border-[var(--border)] bg-white p-0.5">
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => onChange(it.key)}
          className={`rounded-md font-medium ${small ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"} ${
            value === it.key ? "bg-[#1f6b3a] text-white" : "text-[var(--foreground)] hover:bg-[#f0f3ec]"
          }`}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}

function ToolbarButton({ on, active, label, title }: { on: () => void; active?: boolean; label: string; title: string }) {
  return (
    <button
      type="button"
      title={title}
      onMouseDown={(e) => e.preventDefault()}
      onClick={on}
      className={`min-w-8 h-8 px-2 rounded text-sm font-medium ${active ? "bg-[#1f6b3a] text-white" : "text-[var(--foreground)] hover:bg-[#eef2e8]"}`}
    >
      {label}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="w-px h-5 bg-[var(--border)] mx-1" />;
}

function Toolbar({ editor, onLink }: { editor: Editor | null; onLink: () => void }) {
  if (!editor) return <div className="h-10 border-b border-[var(--border)] bg-[#f7f9f4]" />;

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-[var(--border)] bg-[#f7f9f4]">
      <ToolbarButton title="Bold" label="B" active={editor.isActive("bold")} on={() => editor.chain().focus().toggleBold().run()} />
      <ToolbarButton title="Italic" label="I" active={editor.isActive("italic")} on={() => editor.chain().focus().toggleItalic().run()} />
      <ToolbarButton title="Underline" label="U" active={editor.isActive("underline")} on={() => editor.chain().focus().toggleUnderline().run()} />
      <ToolbarDivider />
      <ToolbarButton title="Heading 2" label="H2" active={editor.isActive("heading", { level: 2 })} on={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} />
      <ToolbarButton title="Heading 3" label="H3" active={editor.isActive("heading", { level: 3 })} on={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
      <ToolbarDivider />
      <ToolbarButton title="Bullet list" label="• List" active={editor.isActive("bulletList")} on={() => editor.chain().focus().toggleBulletList().run()} />
      <ToolbarButton title="Numbered list" label="1. List" active={editor.isActive("orderedList")} on={() => editor.chain().focus().toggleOrderedList().run()} />
      <ToolbarButton title="Quote" label="❝" active={editor.isActive("blockquote")} on={() => editor.chain().focus().toggleBlockquote().run()} />
      <ToolbarDivider />
      <ToolbarButton title="Link" label="🔗" active={editor.isActive("link")} on={onLink} />
      <ToolbarDivider />
      <ToolbarButton title="Undo" label="↶" on={() => editor.chain().focus().undo().run()} />
      <ToolbarButton title="Redo" label="↷" on={() => editor.chain().focus().redo().run()} />
    </div>
  );
}
