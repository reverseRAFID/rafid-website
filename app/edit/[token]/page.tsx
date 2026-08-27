import { notFound, redirect } from "next/navigation";
import { adminPathToken, isAdminConfigured } from "@/lib/auth";
import { EditorGate } from "../_gate";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Edit CV",
  robots: { index: false, follow: false },
};

/**
 * Optional unguessable alias for /edit, active only when ADMIN_PATH_TOKEN is
 * set. It is extra obscurity on top of the password, not a replacement for it —
 * the same EditorGate still demands a sign-in.
 */
export default async function EditTokenPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // Nothing configured yet: send them to /edit, which explains what is missing.
  if (!isAdminConfigured()) redirect("/edit");

  const expected = adminPathToken();
  if (!expected || token !== expected) notFound();

  return <EditorGate />;
}
