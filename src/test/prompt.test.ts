import { describe, expect, it } from "vitest";
import { buildMessages, fillVars } from "@/lib/prompt";
import { mapCard } from "@/lib/card";

describe("prompt", () => {
  it("replaces {{char}} and {{user}}", () => {
    expect(fillVars("{{user}} meets {{char}}", "Vermeil", "Saltmen")).toBe("Saltmen meets Vermeil");
  });
  it("puts the character in the system prompt", () => {
    const m = buildMessages(
      { id: "1", name: "Vermeil", tagline: "", description: "A demon", greeting: "", definition: "", avatar: "", tags: [], creator: "me", createdAt: 0 },
      { name: "Salt", avatar: "", bio: "" },
      [{ id: "a", role: "user", content: "hi", ts: 0 }],
      "",
    );
    expect(m[0]?.content).toContain("You are Vermeil");
    expect(m[1]).toEqual({ role: "user", content: "hi" });
  });
  it("maps a V2 card", () => {
    expect(mapCard({ data: { name: "X", first_mes: "Hello" } }).greeting).toBe("Hello");
  });
});
