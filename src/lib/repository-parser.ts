import type { RemoteCard } from "./repositories";

function decode(value: string): string {
  return value
    .replace(/&#(\d+);/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([\da-f]+);/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function text(value: string): string {
  return decode(
    value
      .replace(/<!--[\s\S]*?-->/g, "")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );
}

function attribute(tag: string, name: string): string {
  const match = tag.match(new RegExp(`\\b${name}=["']([^"']*)["']`, "i"));
  return match?.[1] ? decode(match[1]) : "";
}

function anchors(html: string): { href: string; body: string }[] {
  const result: { href: string; body: string }[] = [];
  const pattern = /<a\b[^>]*\bhref=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  for (let match = pattern.exec(html); match; match = pattern.exec(html)) {
    if (match[1] !== undefined && match[2] !== undefined) {
      result.push({ href: decode(match[1]), body: match[2] });
    }
  }
  return result;
}

export function parseRisuCards(html: string): RemoteCard[] {
  return anchors(html).flatMap(({ href, body }) => {
    const match = href.match(/^\/character\/([\da-f-]{36})$/i);
    const image = body.match(/<img\b[^>]*>/i)?.[0] ?? "";
    const heading = body.match(/<h2\b[^>]*>([\s\S]*?)<\/h2>/i)?.[1] ?? "";
    const paragraph = body.match(/<p\b[^>]*>([\s\S]*?)<\/p>/i)?.[1] ?? "";
    const id = match?.[1];
    const name = text(heading) || attribute(image, "alt");
    if (!id || !name) return [];
    const tags = [...body.matchAll(/href=["'][^"']*q=tag%3A([^"']+)["']/gi)]
      .map((tag) => decodeURIComponent(tag[1] ?? ""))
      .slice(0, 6);
    return [
      {
        source: "risu",
        repositoryId: "risu",
        id,
        name,
        tagline: text(paragraph).slice(0, 240),
        avatar: attribute(image, "src"),
        tags,
        sourceUrl: `https://realm.risuai.net/character/${id}`,
      },
    ];
  });
}

export function parseCharacterTavernCards(html: string): RemoteCard[] {
  return anchors(html).flatMap(({ href, body }) => {
    const match = href.match(/^(?:\.\.\/|\/)?character\/([^/]+)\/([^/?#]+)$/i);
    const image = body.match(/<img\b[^>]*>/i)?.[0] ?? "";
    const heading = body.match(/<h3\b[^>]*>([\s\S]*?)<\/h3>/i)?.[1] ?? "";
    const paragraph = body.match(/<p\b[^>]*>/i)?.[0] ?? "";
    if (!match?.[1] || !match[2]) return [];
    const creator = decodeURIComponent(match[1]);
    const slug = decodeURIComponent(match[2]);
    const name = text(heading) || attribute(image, "alt");
    if (!name) return [];
    const id = `${creator}/${slug}`;
    return [
      {
        source: "character-tavern",
        repositoryId: "character-tavern",
        id,
        name,
        tagline: attribute(paragraph, "title").slice(0, 240),
        avatar: attribute(image, "src"),
        tags: [],
        sourceUrl: `https://character-tavern.com/character/${creator}/${slug}`,
      },
    ];
  });
}
