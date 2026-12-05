import { describe, expect, it } from "vitest";
import {
  appearanceScales,
  DEFAULT_PREFERENCES,
} from "@/lib/preferences";
import { migrateState } from "@/lib/store";

describe("independent appearance sizing", () => {
  it("changes text to 140% while leaving UI elements at 80%", () => {
    expect(
      appearanceScales({ ...DEFAULT_PREFERENCES, fontSize: 140, uiScale: 80 }),
    ).toEqual({ font: "1.4", ui: "0.8" });
  });

  it("changes UI elements to 125% while leaving text at 90%", () => {
    expect(
      appearanceScales({ ...DEFAULT_PREFERENCES, fontSize: 90, uiScale: 125 }),
    ).toEqual({ font: "0.9", ui: "1.25" });
  });

  it("defaults existing saved preferences to 100% UI size", () => {
    const { uiScale, ...oldPreferences } = DEFAULT_PREFERENCES;
    expect(uiScale).toBe(100);
    expect(migrateState({ preferences: oldPreferences }).preferences.uiScale).toBe(100);
  });
});
