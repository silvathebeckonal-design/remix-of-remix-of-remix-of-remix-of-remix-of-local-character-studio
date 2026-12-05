import { describe, expect, it } from "vitest";
import { autoPair, pairInput } from "@/lib/autopair";

describe("autoPair", () => {
  it("typing * inserts ** with cursor between", () =>
    expect(autoPair("hi ", 3, 3, "*")).toEqual({ value: "hi **", cursor: 4 }));
  it("backspace between an empty pair removes both", () =>
    expect(autoPair("a**b", 2, 2, "Backspace")).toEqual({ value: "ab", cursor: 1 }));
  it("pairs brackets", () => expect(autoPair("", 0, 0, "(")).toEqual({ value: "()", cursor: 1 }));
  it("typing the closer steps over it", () =>
    expect(autoPair("()", 1, 1, ")")).toEqual({ value: "()", cursor: 2 }));
  it("wraps a selection", () =>
    expect(autoPair("word", 0, 4, '"')).toEqual({ value: '"word"', cursor: 5 }));
  it("backspace without a pair is untouched", () =>
    expect(autoPair("ab", 1, 1, "Backspace")).toBeNull());
});

describe("phone keyboard input", () => {
  it("pairs punctuation even when the phone never sends a symbol keydown", () => {
    expect(pairInput("hi ", "hi *", 4, "insertText")).toEqual({ value: "hi **", cursor: 4 });
    expect(pairInput("", "(", 1, "insertCompositionText")).toEqual({ value: "()", cursor: 1 });
  });
  it("steps over a closer typed on the phone", () => {
    expect(pairInput("**", "***", 2, "insertText")).toEqual({ value: "**", cursor: 2 });
  });
  it("removes both symbols on a mobile backspace", () => {
    expect(pairInput("**", "*", 0, "deleteContentBackward")).toEqual({ value: "", cursor: 0 });
  });
  it("does not pair pasted punctuation or keyboard word replacements", () => {
    expect(pairInput("", "*", 1, "insertFromPaste")).toBeNull();
    expect(pairInput("hi", "hi!", 3, "insertReplacementText")).toBeNull();
  });
});
