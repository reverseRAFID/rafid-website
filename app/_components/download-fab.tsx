"use client";

import { useEffect, useRef, useState } from "react";
import type { DownloadItem } from "@/lib/downloads";

/**
 * Floating download button, bottom right, present on every page.
 *
 * The formats live behind one press rather than in a panel on a single tab, so
 * the CV is one click away wherever the reader happens to be — but the four
 * formats still get the room to explain how they differ.
 */
export function DownloadFab({ items }: { items: DownloadItem[] }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const firstItem = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    if (!open) return;

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    function onPointerDown(event: MouseEvent | TouchEvent) {
      if (root.current && !root.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("touchstart", onPointerDown);

    // Move focus into the menu so it is reachable by keyboard.
    firstItem.current?.focus();

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("touchstart", onPointerDown);
    };
  }, [open]);

  if (items.length === 0) return null;

  return (
    <div className="fab-root" ref={root}>
      {open && (
        <div className="fab-menu" role="menu" aria-label="Download formats">
          <p className="fab-menu-title">Download CV</p>
          {items.map((item, index) => (
            <a
              key={item.href}
              ref={index === 0 ? firstItem : undefined}
              className={`fab-item${item.primary ? " is-primary" : ""}`}
              href={item.href}
              download
              role="menuitem"
              onClick={() => setOpen(false)}
            >
              <span className="fab-item-label">
                {item.label}
                <span className="fab-item-meta">{item.meta}</span>
              </span>
              <span className="fab-item-desc">{item.description}</span>
            </a>
          ))}
        </div>
      )}

      <button
        type="button"
        className={`fab${open ? " is-open" : ""}`}
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label={open ? "Close download menu" : "Download CV"}
      >
        <svg
          className="fab-icon"
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          {open ? (
            <>
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </>
          ) : (
            <>
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="7 10 12 15 17 10" />
              <line x1="12" y1="15" x2="12" y2="3" />
            </>
          )}
        </svg>
        <span className="fab-label">{open ? "Close" : "Download CV"}</span>
      </button>
    </div>
  );
}
