import { Suspense } from "react";
import { redirect } from "next/navigation";
import { hasEditorSession, getEditorAuthMode } from "@/lib/editor-auth";
import { LoginClient } from "./LoginClient";

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginPageContent />
    </Suspense>
  );
}

async function LoginPageContent() {
  if (await hasEditorSession()) redirect("/");
  const mode = getEditorAuthMode();
  return (
    <LoginClient
      authDisabled={mode === "disabled-development"}
      authMisconfigured={mode === "misconfigured"}
    />
  );
}
