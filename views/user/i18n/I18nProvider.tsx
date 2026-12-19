"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import { cn } from "@/lib/utils";
import { isLocale, setActiveLocale, STORAGE_KEY, type Locale } from "./locale";
import { MESSAGES, type Messages } from "./messages";

interface I18nValue {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Messages;
}

const I18nContext = createContext<I18nValue | null>(null);

const readSaved = (): Locale => {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return isLocale(saved) ? saved : "en";
  } catch {
    return "en";
  }
};

//The portal renders only a text-free splash until redux-persist rehydrates,
//so reading the saved language on the first client render can't cause a
//hydration mismatch - and it avoids an English flash for Bangla readers.
export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    const saved = readSaved();
    setActiveLocale(saved);
    return saved;
  });

  const setLocale = useCallback((next: Locale) => {
    setActiveLocale(next);
    setLocaleState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {
      //private mode - the choice just won't survive a reload
    }
  }, []);

  //screen readers and the browser's hyphenation/spellcheck follow <html lang>
  useEffect(() => {
    document.documentElement.lang = locale;
    return () => {
      document.documentElement.lang = "en";
    };
  }, [locale]);

  const value = useMemo(() => ({ locale, setLocale, t: MESSAGES[locale] }), [locale, setLocale]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nValue {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside <I18nProvider>");
  return ctx;
}

//English / বাংলা toggle; each option is written in its own language
export function LanguageSwitch({ className, onDark }: { className?: string; onDark?: boolean }) {
  const { locale, setLocale, t } = useI18n();
  const options: { value: Locale; label: string }[] = [
    { value: "en", label: t.lang.en },
    { value: "bn", label: t.lang.bn },
  ];
  return (
    <div role="radiogroup" aria-label={t.lang.label} className={cn("flex rounded-2xl p-1", onDark ? "bg-white/15" : "bg-np-surface-muted", className)}>
      {options.map((o) => {
        const active = o.value === locale;
        return (
          <button
            key={o.value}
            type="button"
            role="radio"
            aria-checked={active}
            lang={o.value}
            onClick={() => setLocale(o.value)}
            className={cn(
              "flex-1 cursor-pointer truncate rounded-xl px-3 py-1.5 text-[13px] font-semibold transition-all",
              active ? "bg-white text-np-text shadow-np" : onDark ? "text-white/80 hover:text-white" : "text-np-muted hover:text-np-text",
            )}
          >
            {o.label}
          </button>
        );
      })}
    </div>
  );
}

//round one-tap toggle for tight headers: shows the language it switches to
export function LanguageToggleButton({ className }: { className?: string }) {
  const { locale, setLocale, t } = useI18n();
  const next: Locale = locale === "en" ? "bn" : "en";
  return (
    <button
      type="button"
      onClick={() => setLocale(next)}
      lang={next}
      aria-label={`${t.lang.label}: ${MESSAGES[next].lang[next]}`}
      title={MESSAGES[next].lang[next]}
      className={cn(
        "flex h-10.5 min-w-10.5 shrink-0 cursor-pointer items-center justify-center rounded-full border border-np-border bg-white px-3 text-[13px] font-bold text-np-text transition-colors hover:bg-np-surface-muted",
        className,
      )}
    >
      {t.lang.switchShort}
    </button>
  );
}
