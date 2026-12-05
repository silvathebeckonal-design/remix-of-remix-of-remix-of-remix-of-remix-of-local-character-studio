import { readPngCard, type CardData } from "./card";
import type { DownloadedCard, RemoteCard } from "./repositories";
import { resizeImage } from "./store";

type ChubNode = {
  fullPath?: string;
  name?: string;
  tagline?: string;
  description?: string;
  topics?: string[];
};

function pathParts(path: string): string[] {
  const parts = path.split("/").filter(Boolean);
  if (parts.length !== 2 || parts.some((part) => part === "." || part === "..")) {
    throw new Error("Invalid Chub card path.");
  }
  return parts;
}

export async function searchChub(query: string): Promise<RemoteCard[]> {
  const params = new URLSearchParams({
    search: query,
    first: "24",
    page: "1",
    namespace: "characters",
    nsfw: "false",
    nsfl: "false",
    nsfw_only: "false",
    chub: "true",
    count: "false",
    include_forks: "true",
    venus: "false",
    min_tokens: "0",
    ...(query ? {} : { sort: "download_count" }),
  });
  const response = await fetch(`https://api.chub.ai/search?${params}`, {
    headers: { Accept: "application/json" },
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok)
    throw new Error(`Chub returned ${response.status}. Try again from another connection.`);
  const json = (await response.json()) as { data?: { nodes?: ChubNode[] }; nodes?: ChubNode[] };
  const nodes = json.data?.nodes ?? json.nodes ?? [];
  return nodes.flatMap((node) => {
    if (!node.fullPath || !node.name) return [];
    try {
      pathParts(node.fullPath);
    } catch {
      return [];
    }
    return [
      {
        source: "chub",
        repositoryId: "chub",
        id: node.fullPath,
        name: node.name,
        tagline: (node.tagline || node.description || "").slice(0, 240),
        avatar: `https://avatars.charhub.io/avatars/${pathParts(node.fullPath).map(encodeURIComponent).join("/")}/avatar.webp`,
        tags: (node.topics ?? []).slice(0, 6),
        sourceUrl: `https://chub.ai/characters/${node.fullPath}`,
      },
    ];
  });
}

export async function downloadChub(card: RemoteCard): Promise<DownloadedCard> {
  const path = pathParts(card.id).map(encodeURIComponent).join("/");
  const response = await fetch(`https://avatars.charhub.io/avatars/${path}/chara_card_v2.png`, {
    signal: AbortSignal.timeout(30_000),
  });
  if (!response.ok) throw new Error(`Chub card download returned ${response.status}.`);
  const buffer = await response.arrayBuffer();
  const data: CardData | null = readPngCard(buffer);
  if (!data?.name) throw new Error("Chub did not return a readable character card.");
  return { ...data, avatar: await resizeImage(new Blob([buffer]), 512) };
}
