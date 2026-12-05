import { useSyncExternalStore } from "react";
import { migrateProfile, type Profile } from "./profile";
import { DEFAULT_MODEL, PROVIDERS, type Connection, type ModelConfig } from "./models";
import { DEFAULT_PREFERENCES, type AppPreferences } from "./preferences";
import type { CustomRepository } from "./repositories";

export type { Profile } from "./profile";
export type Character = {
  id: string;
  name: string;
  tagline: string;
  description: string;
  greeting: string;
  definition: string;
  avatar: string;
  tags: string[];
  creator: string;
  createdAt: number;
  liked?: boolean;
  imported?: boolean;
  repository?: string;
  remoteId?: string;
};
export type Message = { id: string; role: "user" | "assistant"; content: string; ts: number };
export type Chat = {
  messages: Message[];
  memory: string;
  wallpaper: string;
  updatedAt: number;
  modelConfig?: ModelConfig;
  personaId?: string;
};
export type ArchivedChat = Chat & { id: string; characterId: string; archivedAt: number };
export type Persona = Profile & { id: string };
export type Settings = ModelConfig;
export type State = {
  profile: Profile | null;
  characters: Character[];
  chats: Record<string, Chat>;
  settings: Settings;
  connections: Connection[];
  preferences: AppPreferences;
  personas: Persona[];
  defaultPersonaId: string;
  archived: ArchivedChat[];
  repositories: CustomRepository[];
};

const KEY = "msgai:v1";
export const defaultState: State = {
  profile: null,
  characters: [],
  chats: {},
  settings: DEFAULT_MODEL,
  connections: [
    {
      id: "openai",
      provider: "openai",
      name: "OpenAI",
      baseUrl: "https://api.openai.com/v1",
      apiKey: "",
      models: [],
      auth: "key",
      verified: false,
    },
  ],
  preferences: DEFAULT_PREFERENCES,
  personas: [],
  defaultPersonaId: "",
  archived: [],
  repositories: [],
};

// Device storage keeps saved keys so they survive restarts; exports strip them.
export function serializeForStorage(s: State): string {
  return JSON.stringify(s);
}
export function serializeState(s: State): string {
  return JSON.stringify({
    ...s,
    connections: s.connections.map((c) => ({ ...c, apiKey: "", verified: false })),
  });
}
export function migrateState(
  saved: Omit<Partial<State>, "settings" | "preferences"> & {
    settings?: Partial<ModelConfig> & { apiKey?: string };
    preferences?: Partial<AppPreferences>;
  },
): State {
  const previousConnections =
    saved.connections ??
    defaultState.connections.map((c) => ({ ...c, apiKey: saved.settings?.apiKey ?? "" }));
  const connections = previousConnections.filter(
    (c) => PROVIDERS.some((p) => p.id === c.provider) && !c.baseUrl.includes("openrouter.ai"),
  );
  const removedIds = new Set(
    previousConnections.filter((c) => !connections.includes(c)).map((c) => c.id),
  );
  const cleanConfig = (config: ModelConfig) => {
    if (removedIds.has(config.connectionId) || config.connectionId === "openrouter")
      return { ...config, connectionId: "gemini", model: "gemini-3.5-flash-lite" };
    if (config.connectionId === "gemini" && config.model === "gemini-2.5-flash")
      return { ...config, model: "gemini-3.5-flash-lite" };
    return config;
  };
  return {
    ...defaultState,
    ...saved,
    profile: saved.profile ? migrateProfile(saved.profile) : null,
    settings: cleanConfig({
      ...DEFAULT_MODEL,
      connectionId: saved.settings?.connectionId ?? DEFAULT_MODEL.connectionId,
      model: saved.settings?.model ?? DEFAULT_MODEL.model,
      temperature: saved.settings?.temperature ?? DEFAULT_MODEL.temperature,
      maxTokens: saved.settings?.maxTokens ?? DEFAULT_MODEL.maxTokens,
      instructions: saved.settings?.instructions ?? "",
    }),
    chats: Object.fromEntries(
      Object.entries(saved.chats ?? {}).map(([id, chat]) => [
        id,
        { ...chat, ...(chat.modelConfig ? { modelConfig: cleanConfig(chat.modelConfig) } : {}) },
      ]),
    ),
    archived: (saved.archived ?? []).map((chat) => ({
      ...chat,
      ...(chat.modelConfig ? { modelConfig: cleanConfig(chat.modelConfig) } : {}),
    })),
    connections: connections.length
      ? connections
      : [
          {
            id: "gemini",
            provider: "gemini",
            name: "Google Gemini",
            baseUrl: "https://generativelanguage.googleapis.com/v1beta/openai",
            apiKey: "",
            models: [],
            auth: "key",
            verified: false,
          },
        ],
    preferences: { ...DEFAULT_PREFERENCES, ...saved.preferences },
  };
}

let state: State = defaultState;
let loaded = false;
const listeners = new Set<() => void>();

function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const saved = JSON.parse(raw) as Parameters<typeof migrateState>[0];
      state = migrateState(saved);
      window.localStorage.setItem(KEY, serializeForStorage(state));
    }
  } catch {
    /* corrupt storage: start fresh */
  }
}

export function getState(): State {
  load();
  return state;
}

export function setState(fn: (s: State) => State) {
  state = fn(getState());
  try {
    window.localStorage.setItem(KEY, serializeForStorage(state));
  } catch {
    console.warn("Storage is full — try smaller images.");
  }
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

/** Select a stable slice of state (never build new objects inside the selector). */
export function useStore<T>(sel: (s: State) => T): T {
  return useSyncExternalStore(
    subscribe,
    () => sel(getState()),
    () => sel(defaultState),
  );
}

export function useHydrated() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);

export function emptyChat(): Chat {
  return { messages: [], memory: "", wallpaper: "", updatedAt: Date.now() };
}

export function removeCharacter(s: State, id: string): State {
  const { [id]: removed, ...chats } = s.chats;
  return {
    ...s,
    chats,
    characters: s.characters.filter((character) => character.id !== id),
    archived: s.archived.filter((chat) => chat.characterId !== id),
  };
}

export function resizeImage(file: Blob, size = 320): Promise<string> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, size / Math.max(img.width, img.height));
      const c = document.createElement("canvas");
      c.width = Math.round(img.width * scale);
      c.height = Math.round(img.height * scale);
      c.getContext("2d")?.drawImage(img, 0, 0, c.width, c.height);
      URL.revokeObjectURL(url);
      resolve(c.toDataURL("image/jpeg", 0.85));
    };
    img.onerror = reject;
    img.src = url;
  });
}
