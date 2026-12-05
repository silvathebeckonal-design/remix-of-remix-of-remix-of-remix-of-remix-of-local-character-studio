import { z } from "zod";
import { migrateState, serializeState, type State } from "./store";
import { DEFAULT_PREFERENCES } from "./preferences";
const profile = z.object({ name: z.string().min(1).max(40), avatar: z.string(), bio: z.string() });
const model = z.object({
  connectionId: z.string(),
  model: z.string(),
  temperature: z.number().min(0).max(1),
  maxTokens: z.number().int().min(64).max(32768),
  instructions: z.string(),
});
const chat = z.object({
  messages: z.array(
    z.object({
      id: z.string(),
      role: z.enum(["user", "assistant"]),
      content: z.string(),
      ts: z.number(),
    }),
  ),
  memory: z.string(),
  wallpaper: z.string(),
  updatedAt: z.number(),
  modelConfig: model.optional(),
  personaId: z.string().optional(),
});
const backupSchema = z.object({
  profile: profile.nullable(),
  characters: z.array(
    z.object({
      id: z.string(),
      name: z.string(),
      tagline: z.string(),
      description: z.string(),
      greeting: z.string(),
      definition: z.string(),
      avatar: z.string(),
      tags: z.array(z.string()),
      creator: z.string(),
      createdAt: z.number(),
      liked: z.boolean().optional(),
      imported: z.boolean().optional(),
      repository: z.string().optional(),
      remoteId: z.string().optional(),
    }),
  ),
  chats: z.record(z.string(), chat),
  settings: model,
  connections: z
    .array(
      z.object({
        id: z.string(),
        provider: z.enum([
          "openai",
          "openrouter",
          "anthropic",
          "gemini",
          "groq",
          "mistral",
          "deepseek",
          "ollama",
          "lmstudio",
          "custom",
        ]),
        name: z.string(),
        baseUrl: z.string(),
        models: z.array(z.string()),
        auth: z.enum(["key", "signin"]),
      }),
    )
    .transform((connections) =>
      connections.flatMap((c) => {
        const { provider, ...rest } = c;
        return provider === "openrouter"
          ? []
          : [{ ...rest, provider, apiKey: "", verified: false }];
      }),
    ),
  preferences: z.object({
    theme: z.enum(["system", "light", "dark"]),
    accent: z.enum(["blue", "violet", "rose", "amber", "emerald", "teal"]).default("blue"),
    glass: z.boolean(),
    haptics: z.boolean(),
    sound: z.boolean(),
    notifications: z.boolean(),
    reducedMotion: z.boolean(),
    largeText: z.boolean(),
    fontSize: z.number().min(80).max(140).default(100),
    uiScale: z.number().min(80).max(140).default(100),
    replyDelay: z.number().min(0).max(5000).default(DEFAULT_PREFERENCES.replyDelay),
    typingSpeed: z.number().min(0).max(60).default(DEFAULT_PREFERENCES.typingSpeed),
    chatLayout: z.enum(["plain", "bubbles"]),
    mutedWords: z.array(z.string()),
    interests: z.array(z.string()),
  }),
  personas: z.array(profile.extend({ id: z.string() })),
  defaultPersonaId: z.string(),
  repositories: z
    .array(z.object({ id: z.string(), name: z.string(), url: z.string().url() }))
    .default([]),
  archived: z.array(
    chat.extend({ id: z.string(), characterId: z.string(), archivedAt: z.number() }),
  ),
});
export function readBackup(text: string): State {
  const parsed = backupSchema.safeParse(JSON.parse(text));
  if (!parsed.success)
    throw new Error("This is not a valid msg.ai backup. Your current data has not been changed.");
  const data = parsed.data;
  const cleanChat = (c: z.infer<typeof chat>) => {
    const { modelConfig, personaId, ...rest } = c;
    return {
      ...rest,
      ...(modelConfig ? { modelConfig } : {}),
      ...(personaId !== undefined ? { personaId } : {}),
    };
  };
  return migrateState({
    ...data,
    characters: data.characters.map((c) => {
      const { liked, imported, repository, remoteId, ...rest } = c;
      return {
        ...rest,
        ...(liked !== undefined ? { liked } : {}),
        ...(imported !== undefined ? { imported } : {}),
        ...(repository !== undefined ? { repository } : {}),
        ...(remoteId !== undefined ? { remoteId } : {}),
      };
    }),
    chats: Object.fromEntries(Object.entries(data.chats).map(([id, c]) => [id, cleanChat(c)])),
    archived: data.archived.map((c) => ({
      ...cleanChat(c),
      id: c.id,
      characterId: c.characterId,
      archivedAt: c.archivedAt,
    })),
  });
}
export function downloadBackup(state: State) {
  const url = URL.createObjectURL(new Blob([serializeState(state)], { type: "application/json" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = "msg-ai-backup.json";
  a.click();
  URL.revokeObjectURL(url);
}
