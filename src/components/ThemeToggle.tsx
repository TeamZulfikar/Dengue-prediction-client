"use client";

import { useEffect } from "react";
import { Moon, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

const STORAGE_KEY = "color-scheme";

type ThemeScheme = "light" | "dark";

function readStoredScheme(): ThemeScheme | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY);
    return val === "light" || val === "dark" ? val : null;
  } catch {
    return null;
  }
}

function getSystemScheme(): ThemeScheme {
  return window.matchMedia("(prefers-color-scheme: dark)").matches
    ? "dark"
    : "light";
}

function applyScheme(stored: ThemeScheme | null): void {
  const effective = stored ?? getSystemScheme();
  const meta = document.querySelector('meta[name="color-scheme"]');
  if (meta) {
    meta.setAttribute("content", stored ?? "light dark");
  }
  document.documentElement.classList.toggle("dark", effective === "dark");
}

export default function ThemeToggle({ lang }: { lang: "bn" | "en" }) {
  useEffect(() => {
    const media = window.matchMedia("(prefers-color-scheme: dark)");

    const handleSystemChange = () => {
      // Only adapt when following system; never delete a stored user override.
      if (!readStoredScheme()) {
        applyScheme(null);
      }
    };

    const handleStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) {
        applyScheme(readStoredScheme());
      }
    };

    media.addEventListener("change", handleSystemChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      media.removeEventListener("change", handleSystemChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  function handleToggle() {
    const stored = readStoredScheme();
    const system = getSystemScheme();
    const current = stored ?? system;
    const target: ThemeScheme = current === "dark" ? "light" : "dark";

    const nextStored: ThemeScheme | null = target === system ? null : target;
    try {
      if (nextStored) {
        localStorage.setItem(STORAGE_KEY, nextStored);
      } else {
        localStorage.removeItem(STORAGE_KEY);
      }
    } catch {
      // Still apply theme in-memory even if storage is blocked.
    }
    applyScheme(nextStored);
  }

  return (
    <Button
      type="button"
      variant="outline"
      size="icon-sm"
      onClick={handleToggle}
      title={lang === "bn" ? "থিম পরিবর্তন করুন" : "Toggle color theme"}
      aria-label={lang === "bn" ? "থিম পরিবর্তন করুন" : "Toggle color theme"}
    >
      <Sun className="hidden size-3.5 dark:block" aria-hidden="true" />
      <Moon className="block size-3.5 dark:hidden" aria-hidden="true" />
      <span className="sr-only hidden dark:inline">
        {lang === "bn" ? "লাইট থিমে যান" : "Switch to light theme"}
      </span>
      <span className="sr-only inline dark:hidden">
        {lang === "bn" ? "ডার্ক থিমে যান" : "Switch to dark theme"}
      </span>
    </Button>
  );
}
