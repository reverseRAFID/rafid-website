import "server-only";

import { cookies } from "next/headers";

const COOKIE_NAME = "cv_admin_session";
const SESSION_DAYS = 7;

/**
 * Optional unguessable alias for the editor: /edit/<token>.
 *
 * The editor's real entry point is /edit, gated by password. This is extra
 * obscurity for anyone who wants it, not the security boundary — returning
 * null simply means the alias is off.
 */
export function adminPathToken(): string | null {
  return process.env.ADMIN_PATH_TOKEN || null;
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

/** The password is the whole gate, so it alone decides whether editing exists. */
export function isAdminConfigured(): boolean {
  return adminPassword() !== null;
}

/*
 * Failed-attempt throttle. /edit is a discoverable URL, so the sign-in form
 * will be found by scanners; this makes guessing expensive.
 *
 * Deliberately in-memory: it resets on redeploy and is per serverless instance,
 * so it is a speed bump rather than a real limiter. Combined with a long random
 * password that is enough here. A shared store would be the fix if this ever
 * guarded something more valuable.
 */
const MAX_ATTEMPTS = 8;
const LOCKOUT_MS = 10 * 60 * 1000;
let failures = 0;
let lockedUntil = 0;

export function loginLockoutRemainingMs(): number {
  return Math.max(0, lockedUntil - Date.now());
}

function recordFailure(): void {
  failures += 1;
  if (failures >= MAX_ATTEMPTS) {
    lockedUntil = Date.now() + LOCKOUT_MS;
    failures = 0;
  }
}

function recordSuccess(): void {
  failures = 0;
  lockedUntil = 0;
}

export async function verifyPassword(candidate: string): Promise<boolean> {
  const expected = adminPassword();
  if (!expected) return false;

  if (loginLockoutRemainingMs() > 0) return false;

  if (timingSafeEqual(candidate, expected)) {
    recordSuccess();
    return true;
  }

  recordFailure();
  return false;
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
