"use client";

import { useCallback, useSyncExternalStore, type ReactNode } from "react";

export const CRT_STORAGE_KEY = "arcade.crt";
const CRT_EVENT = "arcade:crt-change";
const REDUCED_MOTION_QUERY = "(prefers-reduced-motion: reduce)";

function readStored(): "on" | "off" | null {
  try {
    const value = window.localStorage.getItem(CRT_STORAGE_KEY);
    return value === "on" || value === "off" ? value : null;
  } catch {
    return null;
  }
}

function prefersReducedMotion(): boolean {
  return typeof window.matchMedia === "function" && window.matchMedia(REDUCED_MOTION_QUERY).matches;
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CRT_EVENT, onChange);
  const media = typeof window.matchMedia === "function" ? window.matchMedia(REDUCED_MOTION_QUERY) : null;
  media?.addEventListener("change", onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CRT_EVENT, onChange);
    media?.removeEventListener("change", onChange);
  };
}

/** A saved choice wins; otherwise effects default to off when the user prefers reduced motion. */
function getSnapshot(): boolean {
  const stored = readStored();
  if (stored) return stored === "on";
  return !prefersReducedMotion();
}

export function CrtFrame({ children }: { children: ReactNode }) {
  const effectsOn = useSyncExternalStore(subscribe, getSnapshot, () => false);

  const toggle = useCallback(() => {
    try {
      window.localStorage.setItem(CRT_STORAGE_KEY, getSnapshot() ? "off" : "on");
    } catch {
      // Storage can be unavailable (private mode); the toggle then lasts until reload.
    }
    window.dispatchEvent(new Event(CRT_EVENT));
  }, []);

  return (
    <div data-crt={effectsOn ? "on" : "off"} className="crt-frame relative min-h-screen">
      {effectsOn ? <div aria-hidden="true" data-testid="crt-overlay" className="crt-overlay" /> : null}
      <div className="relative z-10 flex min-h-screen flex-col">
        {children}
        <footer className="mt-auto flex justify-end px-4 py-4">
          <button
            type="button"
            className="btn btn-secondary text-xs"
            aria-pressed={effectsOn}
            onClick={toggle}
          >
            CRT effects <span aria-hidden="true">{effectsOn ? "[ON]" : "[OFF]"}</span>
          </button>
        </footer>
      </div>
    </div>
  );
}
