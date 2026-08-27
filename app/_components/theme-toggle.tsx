"use client";

/**
 * Light/dark toggle.
 *
 * Deliberately holds no React state: which icon shows is decided purely by CSS
 * off the `data-theme` attribute plus the prefers-color-scheme media query.
 * Server and client therefore render identical markup, so there is no
 * hydration mismatch and no need to wait for mount before showing the control.
 *
 * Three states matter: no attribute means "follow the OS", while
 * data-theme="light"/"dark" is an explicit choice that overrides it.
 */
export function ThemeToggle() {
  function toggle() {
    const root = document.documentElement;
    const explicit = root.getAttribute("data-theme");
    const current =
      explicit ??
      (window.matchMedia("(prefers-color-scheme: dark)").matches
        ? "dark"
        : "light");
    const next = current === "dark" ? "light" : "dark";

    root.setAttribute("data-theme", next);
    try {
      localStorage.setItem("theme", next);
    } catch {
      // Private browsing or blocked storage: the choice just won't persist.
    }
  }

  return (
    <button
      type="button"
      className="theme-toggle"
      onClick={toggle}
      aria-label="Toggle light and dark theme"
      title="Toggle light and dark theme"
    >
      <span className="theme-icon is-moon" aria-hidden="true">
        ☾
      </span>
      <span className="theme-icon is-sun" aria-hidden="true">
        ☀
      </span>
    </button>
  );
}
