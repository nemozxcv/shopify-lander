"use client";

import { Puck, type Data } from "@measured/puck";
import "@measured/puck/puck.css";
import { Monitor, Smartphone, Tablet } from "lucide-react";
import { puckConfig } from "@/puck/config";

export function EditorClient({
  slug,
  initialData,
}: {
  slug: string;
  initialData: Data;
}) {
  async function handlePublish(data: Data) {
    const res = await fetch(`/api/pages/${slug}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ data }),
    });
    if (res.ok) {
      window.open(`/p/${slug}`, "_blank");
    } else {
      alert("Failed to save page.");
    }
  }

  return (
    <Puck
      config={puckConfig}
      data={initialData}
      onPublish={handlePublish}
      viewports={[
        { width: 375, height: "auto", label: "Mobile", icon: <Smartphone size={16} /> },
        { width: 768, height: "auto", label: "Tablet", icon: <Tablet size={16} /> },
        { width: 1280, height: "auto", label: "Desktop", icon: <Monitor size={16} /> },
      ]}
    />
  );
}