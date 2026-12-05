import type { Character } from "./store";

export type CardData = Partial<Omit<Character, "id" | "createdAt" | "avatar">>;

type RawCard = {
  name?: string;
  description?: string;
  personality?: string;
  scenario?: string;
  first_mes?: string;
  mes_example?: string;
  creator_notes?: string;
  tags?: string[];
  creator?: string;
};

export function mapCard(json: unknown): CardData {
  const root = (json ?? {}) as { data?: RawCard } & RawCard;
  const d: RawCard = root.data ?? root;
  const description = [d.description, d.personality && `Personality: ${d.personality}`, d.scenario && `Scenario: ${d.scenario}`]
    .filter(Boolean)
    .join("\n\n");
  return {
    name: d.name ?? "",
    tagline: (d.creator_notes ?? "").slice(0, 80),
    description,
    greeting: d.first_mes ?? "",
    definition: d.mes_example ?? "",
    tags: Array.isArray(d.tags) ? d.tags.slice(0, 6) : [],
    ...(d.creator ? { creator: d.creator } : {}),
  };
}

/** Reads the embedded character JSON ("chara" / "ccv3" tEXt chunk) from a PNG character card. */
export function readPngCard(buf: ArrayBuffer): CardData | null {
  const v = new DataView(buf);
  const bytes = new Uint8Array(buf);
  if (v.getUint32(0) !== 0x89504e47) return null;
  let off = 8;
  let found: string | null = null;
  while (off + 8 <= bytes.length) {
    const len = v.getUint32(off);
    const type = String.fromCharCode(...bytes.slice(off + 4, off + 8));
    if (type === "tEXt") {
      const chunk = bytes.slice(off + 8, off + 8 + len);
      const z = chunk.indexOf(0);
      const kw = new TextDecoder().decode(chunk.slice(0, z));
      const text = new TextDecoder("latin1").decode(chunk.slice(z + 1));
      if (kw === "ccv3" || (kw === "chara" && !found)) found = text;
    }
    if (type === "IEND") break;
    off += 12 + len;
  }
  if (!found) return null;
  try {
    const json = new TextDecoder().decode(Uint8Array.from(atob(found), (c) => c.charCodeAt(0)));
    return mapCard(JSON.parse(json));
  } catch {
    return null;
  }
}
