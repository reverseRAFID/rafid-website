"use client";

import { useActionState } from "react";
import { login, type ActionResult } from "./actions";
import { ThemeToggle } from "@/app/_components/theme-toggle";

export function LoginForm() {
  const [state, action, pending] = useActionState<ActionResult | null, FormData>(
    login,
    null
  );

  return (
    <div className="wrap editor-gate">
      <div className="topbar">
        <ThemeToggle />
      </div>
      <h1 className="name">Edit CV</h1>
      <p className="tagline">Sign in to edit the site and the LaTeX source.</p>

      <form action={action} className="editor-gate-form">
        <label className="field">
          <span className="field-label">Password</span>
          <input
            className="field-input"
            type="password"
            name="password"
            autoComplete="current-password"
            autoFocus
            required
          />
        </label>

        <button className="button" type="submit" disabled={pending}>
          {pending ? "Checking…" : "Sign in"}
        </button>
      </form>

      {state && !state.ok && <p className="editor-status is-error">{state.message}</p>}
    </div>
  );
}
