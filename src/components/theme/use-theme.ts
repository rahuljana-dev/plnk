"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";

import { THEME_KEY, type Theme } from "@/lib/theme";

// The class on <html> is the single source of truth.
function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["class"] });
  // Follow a change made in another tab.
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY) apply(event.newValue === "dark" ? "dark" : "light");
  };
  window.addEventListener("storage", onStorage);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", onStorage);
  };
}

const apply = (theme: Theme) =>
  document.documentElement.classList.toggle("dark", theme === "dark");

export function setTheme(theme: Theme) {
  apply(theme);
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Storage can be blocked; the choice then lasts until the page reloads.
  }
}

export function useTheme() {
  // React's development remount can drop the class the head script added.
  useLayoutEffect(() => {
    try {
      if (localStorage.getItem(THEME_KEY) === "dark") apply("dark");
    } catch {}
  }, []);

  return useSyncExternalStore<Theme>(
    subscribe,
    () => (document.documentElement.classList.contains("dark") ? "dark" : "light"),
    () => "light",
  );
}
