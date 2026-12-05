/** Horizontal swipes must not mistake scrolling for regeneration. */
export function shouldRegenerateSwipe(dx: number, dy: number) {
  return dx >= 80 && dx > Math.abs(dy) * 1.5;
}

export function shouldDismissSheet(distance: number, height: number) {
  return distance >= Math.min(180, height * 0.45);
}

/** Presentation-only waiting; cancelling never replays the provider request. */
export function waitForPresentation(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException("Stopped", "AbortError"));
      return;
    }
    const stop = () => {
      clearTimeout(timer);
      reject(new DOMException("Stopped", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", stop);
      resolve();
    }, ms);
    signal.addEventListener("abort", stop, { once: true });
  });
}

export async function presentReply(
  text: string,
  delayMs: number,
  characterMs: number,
  signal: AbortSignal,
  onText: (text: string) => void,
) {
  await waitForPresentation(Math.max(0, delayMs), signal);
  if (characterMs <= 0) {
    onText(text);
    return;
  }
  const characters = Array.from(text);
  const started = performance.now();
  let shown = 0;
  while (shown < characters.length) {
    await waitForPresentation(16, signal);
    shown = Math.min(
      characters.length,
      Math.max(shown + 1, Math.floor((performance.now() - started) / characterMs)),
    );
    onText(characters.slice(0, shown).join(""));
  }
}
