export interface LanguageOption {
  code: string;
  name: string;
  nativeName: string;
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", name: "English", nativeName: "English" },
  { code: "hi", name: "Hindi", nativeName: "हिन्दी" },
  { code: "es", name: "Spanish", nativeName: "Español" },
  { code: "fr", name: "French", nativeName: "Français" },
  { code: "de", name: "German", nativeName: "Deutsch" },
  { code: "pt", name: "Portuguese", nativeName: "Português" },
  { code: "ja", name: "Japanese", nativeName: "日本語" },
  { code: "ar", name: "Arabic", nativeName: "العربية" },
  { code: "other", name: "Other", nativeName: "Other" },
];

export const TRANSLATE_TARGETS = SUPPORTED_LANGUAGES.filter((l) => l.code !== "other");

export function getLanguageMeta(code?: string | null): LanguageOption {
  const clean = (code ?? "en").trim().toLowerCase();
  return (
    SUPPORTED_LANGUAGES.find((l) => l.code === clean) ?? SUPPORTED_LANGUAGES[0]
  );
}

export function isValidLanguageCode(code: unknown): code is string {
  return (
    typeof code === "string" &&
    SUPPORTED_LANGUAGES.some((l) => l.code === code.trim().toLowerCase())
  );
}
