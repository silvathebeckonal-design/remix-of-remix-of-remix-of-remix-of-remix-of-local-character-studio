import { describe, expect, it } from "vitest";
import { strToU8, zipSync } from "fflate";
import { readRisuArchive } from "@/lib/risu-archive.server";
import { mapCard } from "@/lib/card";

function archiveResponse(files: Record<string, Uint8Array>) {
  const bytes = zipSync(files);
  return new Response(new ReadableStream({
    start(controller) {
      // Exercise incremental ZIP headers and compressed content.
      for (let offset = 0; offset < bytes.length; offset += 19) {
        controller.enqueue(bytes.slice(offset, offset + 19));
      }
      controller.close();
    },
  }));
}

describe("Risu Realm CharX downloads", () => {
  it("reads the character definition while ignoring bundled media and scripts", async () => {
    const response = archiveResponse({
      "assets/script.lua": strToU8("not executed"),
      "assets/icon/image/iconx.png": new Uint8Array([1, 2, 3]),
      "card.json": strToU8(JSON.stringify({
        spec: "chara_card_v3",
        data: { name: "Bunker 네", description: "A bunker", first_mes: "Welcome", tags: ["simulator"] },
      })),
    });
    expect(mapCard(await readRisuArchive(response))).toMatchObject({
      name: "Bunker 네", description: "A bunker", greeting: "Welcome", tags: ["simulator"],
    });
  });

  it("rejects archives without card.json", async () => {
    await expect(readRisuArchive(archiveResponse({ "assets/icon.png": new Uint8Array([1]) })))
      .rejects.toThrow("did not include a character definition");
  });

  it("rejects invalid character JSON", async () => {
    await expect(readRisuArchive(archiveResponse({ "card.json": strToU8("invalid") })))
      .rejects.toThrow("unreadable character definition");
  });

  it("bounds decompressed definitions, not only compressed archives", async () => {
    await expect(readRisuArchive(archiveResponse({ "card.json": strToU8(" ".repeat(8_000_001)) })))
      .rejects.toThrow("character definition is too large");
  });
});