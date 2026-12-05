import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { mapCard, readPngCard } from "./card";
import { parseCharacterTavernCards, parseRisuCards } from "./repository-parser";
import type { DownloadedCard, RemoteCard } from "./repositories";

const browseInput = z.object({
  source: z.enum(["risu", "character-tavern", "wyvern"]),
  query: z.string().trim().max(100).default(""),
  page: z.number().int().min(1).max(100).default(1),
});
const downloadInput = z.object({
  source: z.enum(["risu", "character-tavern", "wyvern"]),
  id: z.string().min(1).max(300),
  avatar: z.string().url().max(2048).optional(),
});

async function responseText(response: Response, limit = 2_000_000): Promise<string> {
  const length = Number(response.headers.get("content-length") ?? 0);
  if (length > limit) throw new Error("Catalog response is too large.");
  if (!response.body) return response.text();
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let result = "";
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw new Error("Catalog response is too large.");
    }
    result += decoder.decode(value, { stream: true });
  }
  return result + decoder.decode();
}

async function fetchFixed(url: string, accept: string, allowedStatus?: number): Promise<Response> {
  const response = await fetch(url, {
    headers: { Accept: accept, "User-Agent": "msg.ai/1.0" },
    redirect: "manual",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok && response.status !== allowedStatus) {
    console.error(`Card catalog request failed [${response.status}] for ${new URL(url).hostname}`);
    throw new Error(`The catalog returned ${response.status}.`);
  }
  return response;
}

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetchFixed(url, "application/json");
  return JSON.parse(await responseText(response, 8_000_000));
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, offset + 0x8000));
  }
  return btoa(binary);
}

function imageType(bytes: Uint8Array, declared: string): string {
  if (bytes[0] === 0x89 && bytes[1] === 0x50) return "image/png";
  if (bytes[0] === 0xff && bytes[1] === 0xd8) return "image/jpeg";
  if (bytes[0] === 0x52 && bytes[1] === 0x49) return "image/webp";
  if (declared.startsWith("image/")) return declared.split(";")[0] ?? declared;
  throw new Error("The source did not return a supported image.");
}

async function fetchImage(url: string, host: string): Promise<string> {
  const parsed = new URL(url);
  if (parsed.protocol !== "https:" || parsed.hostname !== host) return "";
  try {
    const response = await fetchFixed(parsed.toString(), "image/*");
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength > 8_000_000) return "";
    const bytes = new Uint8Array(buffer);
    return `data:${imageType(bytes, response.headers.get("content-type") ?? "")};base64,${bytesToBase64(bytes)}`;
  } catch {
    return "";
  }
}

function safeId(id: string, pattern: RegExp): string {
  if (!pattern.test(id)) throw new Error("Invalid card identifier.");
  return id;
}

export const browseRepository = createServerFn({ method: "POST" })
  .inputValidator((data) => browseInput.parse(data))
  .handler(async ({ data }): Promise<{ cards: RemoteCard[] }> => {
    if (data.source === "risu") {
      const params = new URLSearchParams({ mode: "character" });
      if (data.query) params.set("q", data.query);
      const response = await fetchFixed(`https://realm.risuai.net/?${params}`, "text/html");
      return { cards: parseRisuCards(await responseText(response)).slice(0, 30) };
    }
    if (data.source === "character-tavern") {
      const params = new URLSearchParams({ page: String(data.page) });
      if (data.query) params.set("query", data.query);
      const response = await fetchFixed(
        `https://character-tavern.com/search/cards?${params}`,
        "text/html",
      );
      return { cards: parseCharacterTavernCards(await responseText(response)).slice(0, 30) };
    }
    const params = new URLSearchParams({ limit: "24", page: String(data.page), rating: "none" });
    if (data.query) params.set("q", data.query);
    else {
      params.set("sort", "popular");
      params.set("order", "DESC");
    }
    const json = (await fetchJson(
      `https://api.wyvern.chat/exploreSearch/characters?${params}`,
    )) as {
      results?: Record<string, unknown>[];
    };
    const cards = (json.results ?? []).flatMap((raw) => {
      const id = typeof raw["id"] === "string" ? raw["id"] : "";
      const name = typeof raw["name"] === "string" ? raw["name"] : "";
      if (!id || !name) return [];
      const creator = (raw["creator"] ?? {}) as Record<string, unknown>;
      const uid = typeof creator["uid"] === "string" ? creator["uid"] : "";
      return [
        {
          source: "wyvern",
          repositoryId: "wyvern",
          id,
          name,
          tagline:
            typeof raw["tagline"] === "string" ? (raw["tagline"] as string).slice(0, 240) : "",
          avatar: typeof raw["avatar"] === "string" ? (raw["avatar"] as string) : "",
          tags: Array.isArray(raw["tags"])
            ? raw["tags"].filter((tag): tag is string => typeof tag === "string").slice(0, 6)
            : [],
          sourceUrl: `https://app.wyvern.chat/profiles/${encodeURIComponent(uid)}/characters/${encodeURIComponent(id)}`,
        },
      ];
    });
    return { cards };
  });

export const downloadRepositoryCard = createServerFn({ method: "POST" })
  .inputValidator((data) => downloadInput.parse(data))
  .handler(async ({ data }): Promise<DownloadedCard> => {
    if (data.source === "risu") {
      const id = safeId(data.id, /^[\da-f-]{36}$/i);
      const response = await fetchFixed(
        `https://realm.risuai.net/api/v1/download/json-v3/${id}?non_commercial=true`,
        "application/json",
        400,
      );
      // Risu's JSON endpoint returns 400 for CharX cards, even when the card is public.
      let json: unknown;
      if (response.status === 400) {
        await response.body?.cancel();
        const archive = await fetchFixed(
          `https://realm.risuai.net/api/v1/download/charx-v3/${id}?non_commercial=true`,
          "application/octet-stream",
        );
        const { readRisuArchive } = await import("./risu-archive.server");
        json = await readRisuArchive(archive);
      } else {
        json = JSON.parse(await responseText(response, 8_000_000));
      }
      const card = mapCard(json);
      if (!card.name) throw new Error("Risu Realm did not return a readable character card.");
      const avatar = data.avatar ? await fetchImage(data.avatar, "sv.risuai.xyz") : "";
      return { ...card, avatar };
    }
    if (data.source === "character-tavern") {
      const id = safeId(data.id, /^[\w-]+\/[\w-]+$/);
      const path = id.split("/").map(encodeURIComponent).join("/");
      const response = await fetchFixed(
        `https://ct-cards.storage.character-tavern.com/${path}.png?action=download`,
        "image/png",
      );
      const buffer = await response.arrayBuffer();
      if (buffer.byteLength > 8_000_000) throw new Error("This card is too large to import.");
      const card = readPngCard(buffer);
      if (!card?.name)
        throw new Error("Character Tavern did not return a readable character card.");
      const bytes = new Uint8Array(buffer);
      return { ...card, avatar: `data:image/png;base64,${bytesToBase64(bytes)}` };
    }
    const id = safeId(data.id, /^[A-Za-z0-9_-]+$/);
    const json = (await fetchJson(
      `https://api.wyvern.chat/characters/${encodeURIComponent(id)}`,
    )) as Record<string, unknown>;
    const card = mapCard(json);
    if (!card.name) throw new Error("Wyvern did not return a readable character card.");
    const tagline =
      typeof json["tagline"] === "string"
        ? (json["tagline"] as string).slice(0, 240)
        : (card.tagline ?? "");
    const avatarUrl = typeof json["avatar"] === "string" ? (json["avatar"] as string) : data.avatar;
    const avatar = avatarUrl ? await fetchImage(avatarUrl, "imagedelivery.net") : "";
    return { ...card, tagline, avatar };
  });
