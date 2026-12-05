export const PAIRS: Record<string, string> = {
  "*": "*",
  '"': '"',
  "'": "'",
  "`": "`",
  _: "_",
  "~": "~",
  "(": ")",
  "[": "]",
  "{": "}",
  "<": ">",
};

export type Edit = { value: string; cursor: number } | null;

/** Obsidian-style pairing: typing an opener inserts its closer; backspace between an empty pair removes both. */
export function autoPair(value: string, start: number, end: number, key: string): Edit {
  if (key === "Backspace") {
    if (start !== end || start === 0) return null;
    const before = value[start - 1] ?? "";
    const after = value[start] ?? "";
    if (PAIRS[before] && PAIRS[before] === after)
      return { value: value.slice(0, start - 1) + value.slice(start + 1), cursor: start - 1 };
    return null;
  }
  const closer = PAIRS[key];
  const isCloser = Object.values(PAIRS).includes(key);
  if (start === end && isCloser && value[start] === key && !(closer && closer !== key))
    return { value, cursor: start + 1 };
  if (!closer) return null;
  // Keep apostrophes inside words natural (don't, it's).
  if (key === "'" && start === end && /\w/.test(value[start - 1] ?? "")) return null;
  const selected = value.slice(start, end);
  return {
    value: value.slice(0, start) + key + selected + closer + value.slice(end),
    cursor: start + 1 + selected.length,
  };
}

/** Android keyboards often emit input events with key=Unidentified, not keydown symbols. */
export function pairInput(previous: string, next: string, cursor: number, inputType: string): Edit {
  if (inputType === "insertFromPaste" || inputType === "insertReplacementText") return null;
  if (next.length === previous.length + 1) {
    const start = cursor - 1;
    const key = next[start] ?? "";
    if (start >= 0 && next.slice(0, start) + next.slice(cursor) === previous) {
      return autoPair(previous, start, start, key);
    }
  }
  if (inputType === "deleteContentBackward" && next.length === previous.length - 1) {
    if (previous.slice(0, cursor) + previous.slice(cursor + 1) === next) {
      return autoPair(previous, cursor + 1, cursor + 1, "Backspace");
    }
  }
  return null;
}
