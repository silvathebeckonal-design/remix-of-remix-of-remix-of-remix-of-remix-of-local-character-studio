import type { ArchivedChat, Character, Chat } from "./store";

export function topicWeights(
  interests: string[],
  characters: Character[],
  chats: Record<string, Chat>,
  archived: ArchivedChat[] = [],
): Map<string, number> {
  const weights = new Map<string, number>();
  const add = (tag: string, amount: number) => {
    const key = tag.trim().toLowerCase();
    if (key) weights.set(key, (weights.get(key) ?? 0) + amount);
  };
  interests.forEach((tag) => add(tag, 5));
  characters.forEach((character) => {
    const conversations = [
      chats[character.id],
      ...archived.filter((chat) => chat.characterId === character.id),
    ];
    const count = conversations.reduce(
      (sum, chat) =>
        sum + (chat?.messages.filter((message) => message.role === "user").length ?? 0),
      0,
    );
    if (count) character.tags.forEach((tag) => add(tag, 3 * Math.log2(1 + count)));
  });
  return weights;
}

export function recommendationScore(
  card: { name: string; tagline: string; tags: string[] },
  weights: Map<string, number>,
): number {
  const tags = new Set(card.tags.map((tag) => tag.toLowerCase()));
  const words = `${card.name} ${card.tagline}`.toLowerCase();
  return [...weights].reduce(
    (score, [topic, weight]) =>
      score + (tags.has(topic) ? weight : words.includes(topic) ? weight * 0.5 : 0),
    0,
  );
}
