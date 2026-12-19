//The portal's active language. Components read it through useI18n() (which
//re-renders them on a switch); plain helpers such as formatMoney() and
//statusLabel() read it from here, and always run inside a component that
//consumes the context, so they re-render along with it.

export type Locale = "en" | "bn";

export const LOCALES: Locale[] = ["en", "bn"];
export const STORAGE_KEY = "np-portal-locale";

let active: Locale = "en";

export const getLocale = (): Locale => active;
export const setActiveLocale = (locale: Locale) => {
  active = locale;
};

export const isLocale = (v: unknown): v is Locale => v === "en" || v === "bn";

const BN_DIGITS = ["০", "১", "২", "৩", "৪", "৫", "৬", "৭", "৮", "৯"];

//0-9 -> ০-৯; leaves every other character alone
export const toBnDigits = (s: string | number): string => String(s).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);

//digits in the active language - for numbers shown to the user, never for
//values sent to the API or held in an input
export const localizeDigits = (s: string | number): string => (active === "bn" ? toBnDigits(s) : String(s));
