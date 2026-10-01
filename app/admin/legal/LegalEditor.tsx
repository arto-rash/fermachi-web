"use client";

import { Chevron } from "@/components/ui";

import { EditorContent, type Editor, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { useT } from "@/components/LocaleProvider";
import type { LegalDoc, LegalDocInput, LegalSection, LegalSlug } from "@/lib/api-types";
import { saveLegalAction } from "./actions";

type Loc = "az" | "en" | "ru";
const SLUGS: LegalSlug[] = ["terms", "privacy"];
const LOCS: Loc[] = ["az", "en", "ru"];

type Doc = { title: string; intro: string; sections: LegalSection[] };
type Store = Record<LegalSlug, Record<Loc, Doc>>;
type Editing = { kind: "intro" } | { kind: "section"; index: number; isNew?: boolean } | null;

function blank(): Doc {
  return { title: "", intro: "", sections: [] };
}

function buildStore(docs: LegalDoc[]): Store {
  const store: Store = {
    terms: { az: blank(), en: blank(), ru: blank() },
    privacy: { az: blank(), en: blank(), ru: blank() },
  };
  for (const d of docs) {
    if (store[d.slug] && (LOCS as string[]).includes(d.locale)) {
      store[d.slug][d.locale as Loc] = {
        title: d.title,
        intro: d.intro ?? "",
        sections: (d.sections ?? []).map((s) => ({ heading: s.heading, body: s.body })),
      };
    }
  }
  return store;
}

function toInput(d: Doc): LegalDocInput {
  return { title: d.title, intro: d.intro.trim() ? d.intro : null, sections: d.sections };
}

function isEmptyHtml(html: string): boolean {
  return html.replace(/<[^>]*>/g, "").trim() === "";
}

export function LegalEditor({ docs }: { docs: LegalDoc[] }) {
  const t = useT();
  const router = useRouter();
  const [store, setStore] = useState<Store>(() => buildStore(docs));
  const [slug, setSlug] = useState<LegalSlug>("terms");
  const [loc, setLoc] = useState<Loc>("az");
  const [editing, setEditing] = useState<Editing>(null);
  const [draftHeading, setDraftHeading] = useState("");
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [pending, start] = useTransition();

  const doc = store[slug][loc];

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
    content: "",
  });

  // Load the content of whatever is being edited (intro or a point's body).
  useEffect(() => {
    if (!editor || !editing) return;
    const html = editing.kind === "intro" ? doc.intro : doc.sections[editing.index]?.body ?? "";
    editor.commands.setContent(html, { emitUpdate: false });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing, editor]);

  function updateDoc(s: Store, mut: (d: Doc) => Doc): Store {
    return { ...s, [slug]: { ...s[slug], [loc]: mut(s[slug][loc]) } };
  }

  // Persist the current slug (all three locales) and refresh.
  function commit(next: Store) {
    setStore(next);
    setStatus("saving");
    start(async () => {
      const d = next[slug];
      const r = await saveLegalAction(slug, { az: toInput(d.az), en: toInput(d.en), ru: toInput(d.ru) });
      setStatus(r.ok ? "saved" : "error");
      if (r.ok) router.refresh();
      else alert(r.message);
    });
  }

  function switchTo(nextSlug: LegalSlug, nextLoc: Loc) {
    setEditing(null);
    setSlug(nextSlug);
    setLoc(nextLoc);
  }

  function openIntro() {
    setEditing({ kind: "intro" });
  }
  function openSection(index: number) {
    setDraftHeading(doc.sections[index]?.heading ?? "");
    setEditing({ kind: "section", index });
  }
  function addPoint() {
    const next = updateDoc(store, (d) => ({ ...d, sections: [...d.sections, { heading: "", body: "" }] }));
    setStore(next);
    setDraftHeading("");
    setEditing({ kind: "section", index: next[slug][loc].sections.length - 1, isNew: true });
  }

  function saveEditing() {
    const html = editor?.getHTML() ?? "";
    const next =
      editing?.kind === "intro"
        ? updateDoc(store, (d) => ({ ...d, intro: isEmptyHtml(html) ? "" : html }))
        : updateDoc(store, (d) => ({
            ...d,
            sections: d.sections.map((s, i) =>
              editing && editing.kind === "section" && i === editing.index
                ? { heading: draftHeading.trim(), body: html }
                : s,
            ),
          }));
    setEditing(null);
    commit(next);
  }

  function cancelEditing() {
    if (editing?.kind === "section" && editing.isNew) {
      setStore(updateDoc(store, (d) => ({ ...d, sections: d.sections.filter((_, i) => i !== editing.index) })));
    }
    setEditing(null);
  }

  function deletePoint(index: number) {
    if (typeof window !== "undefined" && !window.confirm(t.admin.legal.deleteConfirm)) return;
    commit(updateDoc(store, (d) => ({ ...d, sections: d.sections.filter((_, i) => i !== index) })));
  }
  function movePoint(index: number, dir: -1 | 1) {
    const j = index + dir;
    if (j < 0 || j >= doc.sections.length) return;
    commit(
      updateDoc(store, (d) => {
        const next = [...d.sections];
        [next[index], next[j]] = [next[j], next[index]];
        return { ...d, sections: next };
      }),
    );
  }
  function setTitle(v: string) {
    setStore(updateDoc(store, (d) => ({ ...d, title: v })));
    setStatus("idle");
  }

  const editLink = () => {
    if (!editor) return;
    const prev = editor.getAttributes("link").href as string | undefined;
    const url = window.prompt("URL", prev ?? "https://");
    if (url === null) return;
    if (url === "") editor.chain().focus().unsetLink().run();
    else editor.chain().focus().extendMarkRange("link").setLink({ href: url }).run();
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <Tabs items={SLUGS.map((s) => ({ key: s, label: t.legal[s] }))} value={slug} onChange={(v) => switchTo(v as LegalSlug, loc)} />
        <span className="text-[var(--muted)]">·</span>
        <Tabs items={LOCS.map((l) => ({ key: l, label: l.toUpperCase() }))} value={loc} onChange={(v) => switchTo(slug, v as Loc)} small />
        <div className="ml-auto text-xs">
          {status === "saving" && <span className="text-[var(--muted)]">{t.admin.legal.saving}</span>}
          {status === "saved" && <span className="text-[var(--green)]">{t.admin.legal.saved}</span>}
          {status === "error" && <span className="text-[var(--danger)]">{t.admin.legal.error}</span>}
        </div>
      </div>

      {/* Title */}
      <div>
        <label className="text-xs text-[var(--muted)] uppercase tracking-wide">{t.admin.legal.titleLabel}</label>
        <input
          value={doc.title}
          onChange={(e) => setTitle(e.target.value)}
          onBlur={() => commit(store)}
          className="mt-1 w-full px-3 py-2 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[15px] font-semibold"
        />
      </div>

      {/* Intro */}
      <div className="card p-4">
        <div className="flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--muted)] uppercase tracking-wide">{t.admin.legal.intro}</span>
          {editing?.kind !== "intro" && (
            <button type="button" onClick={openIntro} className="btn btn-outline btn-sm">
              {t.admin.legal.edit}
            </button>
          )}
        </div>
        {editing?.kind === "intro" ? (
          <EditorPanel editor={editor} onLink={editLink} onSave={saveEditing} onCancel={cancelEditing} saving={pending} t={t} />
        ) : (
          <div className="ai-markdown mt-2 text-sm text-[var(--foreground)]" dangerouslySetInnerHTML={{ __html: doc.intro || `<span class="text-[var(--muted)]">–</span>` }} />
        )}
      </div>

      {/* Points */}
      <div className="space-y-2.5">
        {doc.sections.map((s, i) => {
          const open = editing?.kind === "section" && editing.index === i;
          return (
            <div key={i} className="card p-4">
              <div className="flex items-start gap-3">
                <span className="mt-0.5 w-6 h-6 shrink-0 rounded-full bg-[var(--primary-soft)] text-[var(--primary)] text-sm font-bold flex items-center justify-center">
                  {i + 1}
                </span>
                <div className="flex-1 min-w-0">
                  {open ? (
                    <input
                      value={draftHeading}
                      onChange={(e) => setDraftHeading(e.target.value)}
                      placeholder={t.admin.legal.heading}
                      autoFocus
                      className="w-full px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--card)] text-[15px] font-semibold"
                    />
                  ) : (
                    <div className="font-semibold text-[15px] truncate">{s.heading || <span className="text-[var(--muted)]">–</span>}</div>
                  )}
                </div>
                {!open && (
                  <div className="flex items-center gap-1 shrink-0">
                    <IconBtn label={<Chevron dir="up" size={14} />} title={t.admin.legal.moveUp} disabled={i === 0 || pending} onClick={() => movePoint(i, -1)} />
                    <IconBtn label={<Chevron dir="down" size={14} />} title={t.admin.legal.moveDown} disabled={i === doc.sections.length - 1 || pending} onClick={() => movePoint(i, 1)} />
                    <button type="button" onClick={() => openSection(i)} className="btn btn-outline btn-sm">
                      {t.admin.legal.edit}
                    </button>
                    <IconBtn label="✕" title={t.admin.legal.delete} disabled={pending} onClick={() => deletePoint(i)} />
                  </div>
                )}
              </div>
              {open ? (
                <EditorPanel editor={editor} onLink={editLink} onSave={saveEditing} onCancel={cancelEditing} saving={pending} t={t} />
              ) : (
                <div className="ai-markdown mt-2 text-sm text-[var(--muted)] line-clamp-2" dangerouslySetInnerHTML={{ __html: s.body }} />
              )}
            </div>
          );
        })}

        <button type="button" onClick={addPoint} disabled={pending || editing !== null} className="btn btn-outline btn-block disabled:opacity-50">
          + {t.admin.legal.addPoint}
        </button>
      </div>
    </div>
  );
}

function EditorPanel({
  editor,
  onLink,
  onSave,
  onCancel,
  saving,
  t,
}: {
  editor: Editor | null;
  onLink: () => void;
  onSave: () => void;
  onCancel: () => void;
  saving: boolean;
  t: ReturnType<typeof useT>;
}) {
  return (
    <div className="mt-3">
      <div className="rounded-lg border border-[var(--border)] bg-[var(--card)] overflow-hidden focus-within:ring-2 focus-within:ring-[var(--primary)]/30">
        <Toolbar editor={editor} onLink={onLink} />
        <div className="px-4 py-3 text-[15px] leading-relaxed [&_.ProseMirror]:min-h-[160px] [&_.ProseMirror]:outline-none [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-5 [&_h2]:mb-2 [&_h3]:font-semibold [&_h3]:mt-4 [&_h3]:mb-1 [&_p]:my-2 [&_ul]:list-disc [&_ul]:pl-6 [&_ol]:list-decimal [&_ol]:pl-6 [&_li]:my-1 [&_a]:text-[var(--primary)] [&_a]:underline [&_blockquote]:border-l-4 [&_blockquote]:border-[var(--border)] [&_blockquote]:pl-4 [&_blockquote]:italic">
          <EditorContent editor={editor} />
        </div>
      </div>
      <div className="mt-2 flex items-center gap-2">
        <button type="button" onClick={onSave} disabled={saving} className="btn btn-primary btn-sm disabled:opacity-50">
          {saving ? t.admin.legal.saving : t.admin.legal.save}
        </button>
        <button type="button" onClick={onCancel} disabled={saving} className="btn btn-ghost btn-sm">
          {t.admin.legal.cancel}
        </button>
      </div>
    </div>
  );
}

function IconBtn({ label, title, onClick, disabled }: { label: React.ReactNode; title: string; onClick: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      title={title}
      aria-label={title}
      onClick={onClick}
      disabled={disabled}
      className="w-8 h-8 rounded-md flex items-center justify-center text-[var(--muted)] hover:bg-[var(--border-soft)] disabled:opacity-30"
    >
      {label}
    </button>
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
    <div className="inline-flex rounded-lg border border-[var(--border)] bg-[var(--card)] p-0.5">
      {items.map((it) => (
        <button
          key={it.key}
          type="button"
          onClick={() => onChange(it.key)}
          className={`rounded-md font-medium ${small ? "px-2.5 py-1 text-xs" : "px-3 py-1.5 text-sm"} ${
            value === it.key ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--foreground)] hover:bg-[var(--border-soft)]"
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
      className={`min-w-8 h-8 px-2 rounded text-sm font-medium ${active ? "bg-[var(--primary)] text-[var(--primary-foreground)]" : "text-[var(--foreground)] hover:bg-[var(--border-soft)]"}`}
    >
      {label}
    </button>
  );
}

function ToolbarDivider() {
  return <span className="w-px h-5 bg-[var(--border)] mx-1" />;
}

function Toolbar({ editor, onLink }: { editor: Editor | null; onLink: () => void }) {
  if (!editor) return <div className="h-10 border-b border-[var(--border)] bg-[var(--background)]" />;

  return (
    <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-[var(--border)] bg-[var(--background)]">
      <ToolbarButton title="Bold" label="B" active={editor.isActive("bold")} on={() => editor.chain().focus().toggleBold().run()} />
      <ToolbarButton title="Italic" label="I" active={editor.isActive("italic")} on={() => editor.chain().focus().toggleItalic().run()} />
      <ToolbarButton title="Underline" label="U" active={editor.isActive("underline")} on={() => editor.chain().focus().toggleUnderline().run()} />
      <ToolbarDivider />
      <ToolbarButton title="Heading 3" label="H3" active={editor.isActive("heading", { level: 3 })} on={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} />
      <ToolbarDivider />
      <ToolbarButton title="Bullet list" label="• List" active={editor.isActive("bulletList")} on={() => editor.chain().focus().toggleBulletList().run()} />
      <ToolbarButton title="Numbered list" label="1. List" active={editor.isActive("orderedList")} on={() => editor.chain().focus().toggleOrderedList().run()} />
      <ToolbarButton title="Quote" label="❝" active={editor.isActive("blockquote")} on={() => editor.chain().focus().toggleBlockquote().run()} />
      <ToolbarDivider />
      <ToolbarButton title="Link" label="Link" active={editor.isActive("link")} on={onLink} />
      <ToolbarDivider />
      <ToolbarButton title="Undo" label="↶" on={() => editor.chain().focus().undo().run()} />
      <ToolbarButton title="Redo" label="↷" on={() => editor.chain().focus().redo().run()} />
    </div>
  );
}
