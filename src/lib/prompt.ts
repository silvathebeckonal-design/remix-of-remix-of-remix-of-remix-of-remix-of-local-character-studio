import type { Character, Message, Profile } from "./store";

export function fillVars(text: string, charName: string, userName: string) {
  return text.replace(/\{\{char\}\}/gi, charName).replace(/\{\{user\}\}/gi, userName);
}

export function buildMessages(
  c: Character,
  user: Profile | null,
  history: Message[],
  memory: string,
): { role: "system" | "user" | "assistant"; content: string }[] {
  const userName = user?.name || "User";
  const sys = [
    `You are ${c.name}, a character in an immersive roleplay chat with ${userName}. Stay in character at all times and never mention being an AI.`,
    `Write actions and narration in *asterisks*, and dialogue in "quotes".`,
    c.description && `Character description:\n${c.description}`,
    c.definition && `Definition / example dialogue:\n${c.definition}`,
    user?.bio && `About ${userName}: ${user.bio}`,
    memory && `Pinned memory: ${memory}`,
  ]
    .filter(Boolean)
    .join("\n\n");
  return [
    { role: "system", content: fillVars(sys, c.name, userName) },
    ...history.map((m) => ({ role: m.role, content: m.content })),
  ];
}
