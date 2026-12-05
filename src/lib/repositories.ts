import { mapCard, readPngCard, type CardData } from "./card";
import { resizeImage } from "./store";

export type BuiltInRepository = "risu" | "chub" | "character-tavern" | "wyvern";
export type CustomRepository = { id: string; name: string; url: string };
export type RemoteCard = {
  source: string;
  repositoryId: string;
  id: string;
  name: string;
  tagline: string;
  avatar: string;
  tags: string[];
  sourceUrl: string;
  downloadUrl?: string;
  data?: CardData;
};
export type DownloadedCard = CardData & { avatar: string };

export const BUILT_IN_REPOSITORIES: readonly {
  id: BuiltInRepository;
  name: string;
}[] = [
  { id: "risu", name: "Risu Realm" },
  { id: "chub", name: "Chub" },
  { id: "character-tavern", name: "Character Tavern" },
  { id: "wyvern", name: "Wyvern" },
];

export function validRepositoryUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return (url.protocol === "https:" || url.protocol === "http:") && Boolean(url.hostname);
  } catch {
    return false;
  }
}

export function repositoryName(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return "Repository";
  }
}

/** Custom repositories are fetched by the user's browser, never through an arbitrary URL proxy. */
export function normalizeCustomCards(json: unknown, repository: CustomRepository): RemoteCard[] {
  const root = (json ?? {}) as { cards?: unknown; characters?: unknown };
  const list = Array.isArray(json)
    ? json
    : Array.isArray(root.cards)
      ? root.cards
      : root.characters;
  if (!Array.isArray(list)) throw new Error("This JSON feed needs a cards array.");
  return list.flatMap((entry, index) => {
    if (!entry || typeof entry !== "object") return [];
    const raw = entry as Record<string, unknown>;
    const data = mapCard(raw);
    const name = String(raw["name"] ?? data.name ?? "").trim();
    if (!name) return [];
    const string = (key: string) => (typeof raw[key] === "string" ? (raw[key] as string) : "");
    const id = string("id") || `${index}-${name}`;
    const downloadUrl = string("cardUrl") || string("downloadUrl");
    const hasCard = Boolean(data.description || data.greeting || data.definition);
    const card: RemoteCard = {
      source: "custom",
      repositoryId: repository.id,
      id,
      name,
      tagline: string("tagline") || data.tagline || "",
      avatar: string("avatar") || string("image") || string("imageUrl"),
      tags: data.tags ?? [],
      sourceUrl: string("url") || repository.url,
      ...(downloadUrl && validRepositoryUrl(downloadUrl) ? { downloadUrl } : {}),
      ...(hasCard ? { data } : {}),
    };
    return [card];
  });
}

export async function fetchCustomRepository(repository: CustomRepository): Promise<RemoteCard[]> {
  if (!validRepositoryUrl(repository.url)) throw new Error("Enter a valid repository URL.");
  const response = await fetch(repository.url, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`${repository.name} returned ${response.status}.`);
  return normalizeCustomCards(await response.json(), repository);
}

async function cachedImage(url: string): Promise<string> {
  if (!url || !validRepositoryUrl(url)) return "";
  try {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    if (!response.ok) return "";
    return await resizeImage(await response.blob(), 512);
  } catch {
    return "";
  }
}

export async function downloadCustomCard(card: RemoteCard): Promise<DownloadedCard> {
  let data = card.data;
  let avatar = "";
  if (card.downloadUrl) {
    const response = await fetch(card.downloadUrl, { signal: AbortSignal.timeout(30_000) });
    if (!response.ok) throw new Error(`Card download returned ${response.status}.`);
    const type = response.headers.get("content-type") ?? "";
    if (type.includes("json") || /\.json(?:$|\?)/i.test(card.downloadUrl)) {
      data = mapCard(await response.json());
    } else {
      const buffer = await response.arrayBuffer();
      data = readPngCard(buffer) ?? undefined;
      if (data) avatar = await resizeImage(new Blob([buffer]), 512);
    }
  }
  if (!data?.name) throw new Error("This repository entry has no downloadable character card.");
  if (!avatar) avatar = (await cachedImage(card.avatar)) || card.avatar;
  return { ...data, avatar };
}
