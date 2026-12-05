"use client";

import { useCallback, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Eye, Globe, Save, Sparkles } from "lucide-react";
import { Puck, type Data } from "@puckeditor/core";
import "@puckeditor/core/puck.css";
import type { ThemeTemplateType } from "@/db";
import { themePuckConfig } from "@/puck/theme/config";

interface ThemeTemplateEditorClientProps {
  type: ThemeTemplateType;
  initialData: Data;
  initialTitle: string;
  initialStatus: "draft" | "published";
}

const TEMPLATE_LABELS: Record<ThemeTemplateType, string> = {
  header: "Global Header",
  footer: "Global Footer",
};

export function ThemeTemplateEditorClient({
  type,
  initialData,
  initialTitle,
  initialStatus,
}: ThemeTemplateEditorClientProps) {
  const [data, setData] = useState<Data>(initialData);
  const dataRef = useRef<Data>(initialData);
  const [title, setTitle] = useState(initialTitle);
  const [status, setStatus] = useState<"draft" | "published">(initialStatus);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState("Changes are saved only when you choose Save draft or Publish.");
  const [revision, setRevision] = useState(0);

  const save = useCallback(async (mode: "draft" | "publish") => {
    if (isSaving) return;
    setIsSaving(true);
    setMessage(mode === "publish" ? "Publishing global layout…" : "Saving draft…");
    try {
      const response = await fetch("/api/theme-builder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, title, data: dataRef.current, mode }),
      });
      const result = await response.json().catch(() => ({})) as { error?: string; status?: "draft" | "published" };
      if (!response.ok) throw new Error(result.error || "Could not save theme template.");
      setStatus(result.status ?? (mode === "publish" ? "published" : status));
      setMessage(mode === "publish" ? "Global layout published to the storefront." : "Draft saved successfully.");
      setRevision((value) => value + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save theme template.");
    } finally {
      setIsSaving(false);
    }
  }, [isSaving, status, title, type]);

  const handleChange = useCallback((next: Data) => {
    dataRef.current = next;
    setData(next);
    if (status === "published") setMessage("You have unpublished changes.");
  }, [status]);

  const handlePublish = useCallback(async (next: Data) => {
    dataRef.current = next;
    setData(next);
    await save("publish");
  }, [save]);

  return (
    <main className="sl-theme-editor-shell">
      <header className="sl-theme-editor-header">
        <div className="sl-theme-editor-header__identity">
          <Link href="/theme-builder" className="sl-theme-back"><ArrowLeft size={16} /> Theme Builder</Link>
          <div className="sl-theme-editor-heading">
            <span className="sl-theme-editor-eyebrow">SHOPIFY LANDER HUB / THEME BUILDER</span>
            <input aria-label="Template name" value={title} onChange={(event) => setTitle(event.target.value)} maxLength={120} />
          </div>
          <span className={`sl-theme-status ${status === "published" ? "is-published" : "is-draft"}`}>
            <span /> {status === "published" ? "Published version" : "Draft workspace"}
          </span>
        </div>
        <div className="sl-theme-editor-actions">
          <span className="sl-theme-save-message" role="status">{message}</span>
          <button type="button" className="sl-theme-button sl-theme-button--secondary" onClick={() => void save("draft")} disabled={isSaving}>
            <Save size={15} /> {isSaving ? "Saving…" : "Save draft"}
          </button>
          <button type="button" className="sl-theme-button sl-theme-button--primary" onClick={() => void save("publish")} disabled={isSaving}>
            <Globe size={15} /> {isSaving ? "Working…" : "Publish"}
          </button>
          <Link className="sl-theme-button sl-theme-button--quiet" href="/theme-builder"><Eye size={15} /> Exit editor</Link>
        </div>
      </header>
      <section className="sl-theme-editor-intro">
        <div>
          <span className="sl-theme-chip"><Sparkles size={12} /> GLOBAL STOREFRONT ELEMENT</span>
          <h1>{TEMPLATE_LABELS[type]}</h1>
          <p>{type === "header" ? "Build the navigation and brand area shared across your storefront pages." : "Build a consistent footer shared across your storefront pages."}</p>
        </div>
        <div className="sl-theme-editor-intro__note"><Check size={15} /> Published layouts appear on public storefront pages. Drafts remain private.</div>
      </section>
      <div className="sl-theme-puck-shell" data-theme-editor-revision={revision}>
        <Puck
          config={themePuckConfig}
          data={data}
          onChange={handleChange}
          onPublish={handlePublish}
          headerTitle={TEMPLATE_LABELS[type]}
          headerPath={`/theme-builder/${type}`}
          dnd={{ enableDragHandle: true }}
          viewports={[
            { width: 375, height: "auto", label: "Mobile (375px)" },
            { width: 768, height: "auto", label: "Tablet (768px)" },
            { width: 1280, height: "auto", label: "Desktop (1280px)" },
          ]}
        />
      </div>
    </main>
  );
}
