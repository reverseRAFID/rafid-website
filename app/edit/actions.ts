"use server";

import { revalidatePath } from "next/cache";
import {
  createSession,
  destroySession,
  loginLockoutRemainingMs,
  requireAdmin,
  verifyPassword,
} from "@/lib/auth";
import { sanitiseCV } from "@/lib/cv-validate";
import { persistCV } from "@/lib/store";

export interface ActionResult {
  ok: boolean;
  message: string;
}

export async function login(
  _previous: ActionResult | null,
  formData: FormData
): Promise<ActionResult> {
  const password = String(formData.get("password") ?? "");

  const lockedFor = loginLockoutRemainingMs();
  if (lockedFor > 0) {
    return {
      ok: false,
      message: `Too many failed attempts. Try again in ${Math.ceil(lockedFor / 60000)} minute(s).`,
    };
  }

  if (!(await verifyPassword(password))) {
    // A uniform delay so a wrong password costs the same as a right one.
    await new Promise((resolve) => setTimeout(resolve, 400));
    return { ok: false, message: "Incorrect password." };
  }

  await createSession();
  return { ok: true, message: "Signed in." };
}

export async function logout(): Promise<void> {
  await destroySession();
}

/**
 * Saves the CV and regenerates main_reordered.tex from the same data.
 *
 * The admin check happens here, not just around the editor page: a Server
 * Action is a POST endpoint that anyone can call directly.
 */
export async function saveCV(input: unknown): Promise<ActionResult> {
  try {
    await requireAdmin();
  } catch {
    return { ok: false, message: "Your session expired. Reload and sign in again." };
  }

  try {
    const result = await persistCV(sanitiseCV(input));

    revalidatePath("/");
    revalidatePath("/cv.tex");

    return { ok: true, message: result.detail };
  } catch (error) {
    return {
      ok: false,
      message: error instanceof Error ? error.message : "Save failed.",
    };
  }
}
