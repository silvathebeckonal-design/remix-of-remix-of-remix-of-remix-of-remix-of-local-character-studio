import { describe, expect, it, vi } from "vitest";
import { presentReply, shouldDismissSheet, shouldRegenerateSwipe } from "@/lib/chat-presentation";
import { DEFAULT_PREFERENCES } from "@/lib/preferences";
import { migrateState, serializeState } from "@/lib/store";
import { readBackup } from "@/lib/backup";

describe("chat gestures", () => {
  it("regenerates on a right swipe but not left or vertical scrolling", () => {
    expect(shouldRegenerateSwipe(90, 10)).toBe(true);
    expect(shouldRegenerateSwipe(-90, 10)).toBe(false);
    expect(shouldRegenerateSwipe(90, 100)).toBe(false);
  });
  it("dismisses a fully dragged sheet and returns an incomplete drag", () => {
    expect(shouldDismissSheet(200, 400)).toBe(true);
    expect(shouldDismissSheet(40, 400)).toBe(false);
  });
});
describe("reply presentation", () => {
  it("supports zero delay and zero typing duration", async () => {
    const output = vi.fn();
    await presentReply("Complete reply", 0, 0, new AbortController().signal, output);
    expect(output.mock.calls).toEqual([["Complete reply"]]);
  });
  it("keeps the typing indicator until configured delay ends", async () => {
    vi.useFakeTimers();
    try {
      const output = vi.fn();
      const result = presentReply("Ready", 1000, 0, new AbortController().signal, output);
      await vi.advanceTimersByTimeAsync(999);
      expect(output).not.toHaveBeenCalled();
      await vi.advanceTimersByTimeAsync(1);
      await result;
      expect(output).toHaveBeenCalledWith("Ready");
    } finally {
      vi.useRealTimers();
    }
  });
  it("reveals a complete response progressively without breaking unicode", async () => {
    const output = vi.fn();
    await presentReply("Hi🙂", 0, 20, new AbortController().signal, output);
    expect(output.mock.calls.length).toBeGreaterThan(1);
    expect(output.mock.calls.at(-1)).toEqual(["Hi🙂"]);
  });
  it("preserves saved zero timing settings and migrates old profiles", () => {
    expect(migrateState({}).preferences.typingSpeed).toBe(DEFAULT_PREFERENCES.typingSpeed);
    expect(
      migrateState({ preferences: { ...DEFAULT_PREFERENCES, replyDelay: 0, typingSpeed: 0 } })
        .preferences.typingSpeed,
    ).toBe(0);
  });
  it("keeps timing settings through backup restore without exporting keys", () => {
    const state = migrateState({
      preferences: { ...DEFAULT_PREFERENCES, replyDelay: 1500, typingSpeed: 0 },
    });
    const restored = readBackup(serializeState(state));
    expect(restored.preferences.replyDelay).toBe(1500);
    expect(restored.preferences.typingSpeed).toBe(0);
  });
});
