import { Unzip, UnzipInflate } from "fflate";

// Extract only the character definition, never the archive's media or executable assets.
export async function readRisuArchive(response: Response): Promise<unknown> {
  const archiveLimit = 64_000_000;
  const cardLimit = 8_000_000;
  if (Number(response.headers.get("content-length") ?? 0) > archiveLimit) {
    throw new Error("This Risu Realm archive is too large to import.");
  }
  if (!response.body) throw new Error("Risu Realm returned an empty character archive.");

  let card: unknown;
  let complete = false;
  let failure: Error | undefined;
  const unzip = new Unzip((file) => {
    if (file.name !== "card.json" || complete || failure) return;
    if ((file.originalSize ?? 0) > cardLimit) {
      failure = new Error("This character definition is too large to import.");
      return;
    }
    const decoder = new TextDecoder();
    let text = "";
    let size = 0;
    file.ondata = (error, bytes, final) => {
      if (failure || complete) return;
      if (error) {
        failure = new Error("Risu Realm returned a damaged character archive.");
        return;
      }
      size += bytes.byteLength;
      if (size > cardLimit) {
        failure = new Error("This character definition is too large to import.");
        file.terminate();
        return;
      }
      text += decoder.decode(bytes, { stream: !final });
      if (final) {
        try {
          card = JSON.parse(text);
          complete = true;
        } catch {
          failure = new Error("Risu Realm returned an unreadable character definition.");
        }
      }
    };
    file.start();
  });
  unzip.register(UnzipInflate);
  const reader = response.body.getReader();
  let size = 0;
  try {
    while (!complete && !failure) {
      const { value, done } = await reader.read();
      if (done) {
        unzip.push(new Uint8Array(), true);
        break;
      }
      size += value.byteLength;
      if (size > archiveLimit) throw new Error("This Risu Realm archive is too large to import.");
      unzip.push(value);
    }
  } finally {
    await reader.cancel();
  }
  if (failure) throw failure;
  if (!complete) throw new Error("Risu Realm did not include a character definition in this archive.");
  return card;
}