import { EditorGate } from "./_gate";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Edit CV",
  robots: { index: false, follow: false },
};

/** The editor's canonical, memorable entry point. Password required. */
export default function EditPage() {
  return <EditorGate />;
}
