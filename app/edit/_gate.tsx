import { isAdminConfigured, isAuthenticated } from "@/lib/auth";
import { loadCV } from "@/lib/cv";
import { Editor } from "./_editor";
import { LoginForm } from "./_login";
import { SetupNotice } from "./_setup";

/**
 * The editor entry point, shared by /edit and /edit/<token>.
 *
 * Three states: not configured at all, configured but signed out, signed in.
 * Both routes funnel through here so there is exactly one place where the
 * decision is made.
 */
export async function EditorGate() {
  if (!isAdminConfigured()) return <SetupNotice />;
  if (!(await isAuthenticated())) return <LoginForm />;

  const cv = await loadCV();
  return <Editor initialCV={cv} />;
}
