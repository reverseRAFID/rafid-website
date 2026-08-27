import "server-only";

import { cookies } from "next/headers";

const COOKIE_NAME = "cv_admin_session";
const SESSION_DAYS = 7;

/**
 * The unguessable path segment for the editor, e.g. /edit/<token>.
 * Unset in production means the editor does not exist at any URL.
 */
export function adminPathToken(): string | null {
  const token = process.env.ADMIN_PATH_TOKEN;
  if (token) return token;
  return process.env.NODE_ENV === "development" ? "dev" : null;
}

function adminPassword(): string | null {
  const password = process.env.ADMIN_PASSWORD;
  if (password) return password;
  return process.env.NODE_ENV === "development" ? "dev" : null;
}

function sessionSecret(): string | null {
  return (
    process.env.ADMIN_SESSION_SECRET ??
    // Derive from the password so a single env var is enough to get started;
    // rotating the password then also invalidates existing sessions.
    (adminPassword() ? `derived:${adminPassword()}` : null)
  );
}

/** Constant-time comparison, so a wrong password leaks no length/prefix info. */
function timingSafeEqual(a: string, b: string): boolean {
  const encoder = new TextEncoder();
  const left = encoder.encode(a);
  const right = encoder.encode(b);
  // Compare a fixed number of bytes regardless of input length.
  let diff = left.length ^ right.length;
  const max = Math.max(left.length, right.length);
  for (let i = 0; i < max; i++) {
    diff |= (left[i] ?? 0) ^ (right[i] ?? 0);
  }
  return diff === 0;
}

function base64url(bytes: ArrayBuffer): string {
  return Buffer.from(bytes).toString("base64url");
}

async function sign(payload: string, secret: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(payload)
  );
  return base64url(signature);
}

export function isAdminConfigured(): boolean {
  return adminPathToken() !== null && adminPassword() !== null;
}

export async function verifyPassword(candidate: string): Promise<boolean> {
  const expected = adminPassword();
  if (!expected) return false;
  return timingSafeEqual(candidate, expected);
}

export async function createSession(): Promise<void> {
  const secret = sessionSecret();
  if (!secret) throw new Error("Admin session secret is not configured.");

  const expires = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  const payload = String(expires);
  const value = `${payload}.${await sign(payload, secret)}`;

  const store = await cookies();
  store.set(COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: new Date(expires),
  });
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function isAuthenticated(): Promise<boolean> {
  const secret = sessionSecret();
  if (!secret) return false;

  const raw = (await cookies()).get(COOKIE_NAME)?.value;
  if (!raw) return false;

  const separator = raw.lastIndexOf(".");
  if (separator < 1) return false;

  const payload = raw.slice(0, separator);
  const signature = raw.slice(separator + 1);
  if (!timingSafeEqual(signature, await sign(payload, secret))) return false;

  const expires = Number(payload);
  return Number.isFinite(expires) && expires > Date.now();
}

/**
 * Guard for every mutating Server Action. Server Actions are reachable by
 * direct POST regardless of what the UI renders, so authorisation has to be
 * re-checked inside the action itself rather than only around the editor page.
 */
export async function requireAdmin(): Promise<void> {
  if (!(await isAuthenticated())) {
    throw new Error("Not authorised.");
  }
}
