import { notFound } from "next/navigation";
import { adminPathToken, isAdminConfigured, isAuthenticated } from "@/lib/auth";
import { loadCV } from "@/lib/cv";
import { Editor } from "./_editor";
import { LoginForm } from "./_login";

export const dynamic = "force-dynamic";
// The editor must never be indexed, even if the secret path leaks.
export const metadata = {
  title: "Edit CV",
  robots: { index: false, follow: false },
};

export default async function EditPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;
  const expected = adminPathToken();

  // Unconfigured in production means the editor exists at no URL at all.
  if (!expected || token !== expected) notFound();

  if (!isAdminConfigured()) {
    return (
      <div className="wrap">
        <h1 className="name">Editor not configured</h1>
        <p className="bio">
          Set <code>ADMIN_PATH_TOKEN</code> and <code>ADMIN_PASSWORD</code> in
          the environment to enable editing.
        </p>
      </div>
    );
  }

  if (!(await isAuthenticated())) {
    return <LoginForm />;
  }

  const cv = await loadCV();
  return <Editor initialCV={cv} />;
}
