import { describe, expect, it } from "vitest";
import { topicWeights, recommendationScore } from "@/lib/recommendations";
import { defaultState, emptyChat, removeCharacter, type Character } from "@/lib/store";

const character: Character = {
  id: "space",
  name: "Pilot",
  tagline: "Space pilot",
  description: "",
  greeting: "Hello",
  definition: "",
  avatar: "",
  tags: ["space"],
  creator: "",
  createdAt: 1,
  imported: true,
};
const candidate = { name: "Astronaut", tagline: "", tags: ["space"] };
describe("personal recommendations", () => {
  it("ranks an interest match above an unrelated character", () => {
    const weights = topicWeights(["SPACE"], [], {});
    expect(recommendationScore(candidate, weights)).toBe(5);
    expect(recommendationScore({ name: "Chef", tagline: "", tags: ["cooking"] }, weights)).toBe(0);
  });
  it("adds increasing bias to topics the user chats with", () => {
    const one = {
      ...emptyChat(),
      messages: [{ id: "1", role: "user" as const, content: "Hi", ts: 1 }],
    };
    const more = {
      ...one,
      messages: [...one.messages, { id: "2", role: "user" as const, content: "Again", ts: 2 }],
    };
    expect(recommendationScore(candidate, topicWeights([], [character], { space: one }))).toBe(3);
    expect(
      recommendationScore(candidate, topicWeights([], [character], { space: more })),
    ).toBeGreaterThan(3);
  });
  it("does not learn from merely opening a character or its greeting", () => {
    const chat = {
      ...emptyChat(),
      messages: [{ id: "1", role: "assistant" as const, content: "Hello", ts: 1 }],
    };
    expect(topicWeights([], [character], { space: chat }).size).toBe(0);
  });
  it("deletes a downloaded character and its chats without touching other characters", () => {
    const state = {
      ...defaultState,
      characters: [character, { ...character, id: "other" }],
      chats: { space: emptyChat(), other: emptyChat() },
    };
    const next = removeCharacter(state, "space");
    expect(next.characters.map((item) => item.id)).toEqual(["other"]);
    expect(Object.keys(next.chats)).toEqual(["other"]);
    expect(state.characters).toHaveLength(2);
  });
});
