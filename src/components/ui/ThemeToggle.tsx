"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

export const THEME_STORAGE_KEY = "eventsphere-theme";

function subscribeToTheme(onChange: () => void): () => void {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener("storage", onChange);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", onChange);
  };
}

function getDarkSnapshot(): boolean {
  return document.documentElement.dataset.theme === "dark";
}

function getServerSnapshot(): boolean {
  return false;
}

/**
 * Dark/light toggle. The initial theme is applied pre-paint by the
 * beforeInteractive script in app/layout.tsx (localStorage, falling back to
 * prefers-color-scheme); this reads the applied attribute via
 * useSyncExternalStore so server/client markup never disagree.
 */
export function ThemeToggle({ className }: { className?: string }) {
  const isDark = useSyncExternalStore(
    subscribeToTheme,
    getDarkSnapshot,
    getServerSnapshot,
  );

  const toggle = () => {
    const next = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Private-mode storage failures: theme still applies for the session.
    }
  };

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      title={isDark ? "Switch to light mode" : "Switch to dark mode"}
      className={className ?? "es-icon-btn"}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}
