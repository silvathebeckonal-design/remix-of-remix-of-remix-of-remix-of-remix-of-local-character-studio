export const ACCENT_SWATCHES = [
  { id: "blue", label: "Blue", value: "oklch(0.6 0.19 255)" },
  { id: "violet", label: "Violet", value: "oklch(0.62 0.21 290)" },
  { id: "rose", label: "Rose", value: "oklch(0.63 0.21 12)" },
  { id: "amber", label: "Amber", value: "oklch(0.72 0.17 70)" },
  { id: "emerald", label: "Emerald", value: "oklch(0.65 0.17 155)" },
  { id: "teal", label: "Teal", value: "oklch(0.64 0.15 195)" },
] as const;
export type AccentId = (typeof ACCENT_SWATCHES)[number]["id"];
export type AppPreferences = {
  theme: "system" | "dark" | "light";
  accent: AccentId;
  glass: boolean;
  haptics: boolean;
  sound: boolean;
  notifications: boolean;
  reducedMotion: boolean;
  largeText: boolean;
  chatLayout: "bubbles" | "plain";
  fontSize: number;
  uiScale: number;
  replyDelay: number;
  typingSpeed: number;
  mutedWords: string[];
  interests: string[];
};
export const DEFAULT_PREFERENCES: AppPreferences = {
  theme: "system",
  accent: "blue",
  glass: true,
  haptics: false,
  sound: false,
  notifications: false,
  reducedMotion: false,
  largeText: false,
  chatLayout: "bubbles",
  fontSize: 100,
  uiScale: 100,
  replyDelay: 0,
  typingSpeed: 12,
  mutedWords: [],
  interests: [],
};
export function appearanceScales(
  preferences: Pick<AppPreferences, "fontSize" | "largeText" | "uiScale">,
) {
  return {
    font: String(((preferences.fontSize ?? 100) / 100) * (preferences.largeText ? 1.1 : 1)),
    ui: String((preferences.uiScale ?? 100) / 100),
  };
}

export function maskMutedWords(text: string, words: string[]) {
  return words.reduce((result, word) => {
    const clean = word.trim();
    if (!clean) return result;
    const escaped = clean.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return result.replace(new RegExp(escaped, "gi"), "•••");
  }, text);
}
