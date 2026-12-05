import { useState } from "react";
import {
  Check,
  Eye,
  EyeOff,
  KeyRound,
  Laptop,
  Loader2,
  RefreshCw,
  Save,
  Search,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { discoverModels, streamReply } from "@/lib/openai";
import { emptyChat, setState, useStore } from "@/lib/store";
import {
  PROVIDERS,
  connectionReady,
  normalizeBaseUrl,
  providerById,
  resolveModel,
  type Connection,
  type ModelConfig,
  type ProviderId,
} from "@/lib/models";
import { cn } from "@/lib/utils";
import { ChoiceField } from "./ChoiceField";

const CATEGORIES = [
  { id: "key", label: "API keys", icon: KeyRound },
  { id: "local", label: "Local models", icon: Laptop },
] as const;
export function ModelSettings({ chatId }: { chatId?: string }) {
  const settings = useStore((s) => s.settings);
  const connections = useStore((s) => s.connections);
  const chat = useStore((s) => (chatId ? s.chats[chatId] : undefined));
  const initial = resolveModel(settings, chat?.modelConfig);
  const existing = connections.find((c) => c.id === initial.connectionId);
  const [config, setConfig] = useState<ModelConfig>(initial);
  const [inherit, setInherit] = useState(Boolean(chatId && !chat?.modelConfig));
  const [category, setCategory] = useState<"key" | "local">(
    existing ? providerById(existing.provider).category : "key",
  );
  const [connection, setConnection] = useState<Connection>(
    existing ?? {
      id: "gemini",
      provider: "gemini",
      name: "Google Gemini",
      baseUrl: providerById("gemini").baseUrl,
      apiKey: "",
      models: [],
      auth: "key",
      verified: false,
    },
  );
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState<"models" | "test" | null>(null);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const provider = providerById(connection.provider);
  const models = [
    ...new Set([...connection.models, ...provider.models, ...(config.model ? [config.model] : [])]),
  ].filter((m) => m.toLowerCase().includes(search.toLowerCase()));
  function chooseProvider(id: ProviderId) {
    const p = providerById(id);
    const saved = connections.find((c) => c.provider === id);
    const next: Connection = saved ?? {
      id,
      provider: id,
      name: p.name,
      baseUrl: p.baseUrl,
      apiKey: "",
      models: [],
      auth: "key",
      verified: false,
    };
    setConnection(next);
    setConfig({ ...config, connectionId: next.id, model: next.models[0] ?? p.models[0] ?? "" });
    setError("");
    setSuccess("");
    setSearch("");
    setShow(false);
  }
  function chooseCategory(id: typeof category) {
    setCategory(id);
    if (provider.category !== id) chooseProvider(id === "key" ? "gemini" : "ollama");
  }
  function persist(verified = connection.verified) {
    const next = { ...connection, baseUrl: normalizeBaseUrl(connection.baseUrl), verified };
    setConnection(next);
    setState((s) => ({
      ...s,
      connections: [...s.connections.filter((c) => c.id !== next.id), next],
      ...(!chatId
        ? { settings: config }
        : {
            chats: {
              ...s.chats,
              [chatId]: { ...(s.chats[chatId] ?? emptyChat()), modelConfig: config },
            },
          }),
    }));
  }
  async function discover() {
    setBusy("models");
    setError("");
    setSuccess("");
    try {
      const available = await discoverModels(connection, AbortSignal.timeout(20000));
      setConnection({ ...connection, models: available });
      if (!config.model && available[0]) setConfig({ ...config, model: available[0] });
      setSuccess(
        available.length ? `${available.length} models found` : "No models loaded on this server.",
      );
    } catch (e) {
      setError(e instanceof Error ? e.message : "Model discovery failed");
    } finally {
      setBusy(null);
    }
  }
  async function test() {
    setBusy("test");
    setError("");
    setSuccess("");
    try {
      let reply = "";
      await streamReply({
        connection,
        config: { ...config, maxTokens: 64, instructions: "" },
        messages: [{ role: "user", content: "Say hello in a short sentence." }],
        onToken: (t) => {
          reply += t;
        },
        signal: AbortSignal.timeout(30000),
      });
      persist(true);
      setSuccess(`Connected · ${reply}`);
    } catch (e) {
      setConnection({ ...connection, verified: false });
      setError(e instanceof Error ? e.message : "Connection failed");
    } finally {
      setBusy(null);
    }
  }
  function applyGlobalDefaults() {
    if (!chatId) return;
    setState((s) => {
      const current = s.chats[chatId] ?? emptyChat();
      const { modelConfig: _override, ...rest } = current;
      return { ...s, chats: { ...s.chats, [chatId]: rest } };
    });
    toast.success("Using global model settings");
  }
  return (
    <section aria-labelledby="model-settings-title" className="model-settings py-3">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 id="model-settings-title" className="text-base font-semibold">
          Model settings
        </h2>
        <span className="text-xs text-muted-foreground">
          {chatId ? "This chat" : "Global defaults"}
        </span>
      </div>
      {chatId && (
        <div className="mb-4 flex items-center justify-between border-b border-border pb-4">
          <label htmlFor="inherit-model">Use global settings</label>
          <Switch
            id="inherit-model"
            checked={inherit}
            onCheckedChange={(v) => {
              setInherit(v);
              if (v) applyGlobalDefaults();
            }}
          />
        </div>
      )}
      {inherit ? (
        <p className="py-4 text-sm text-muted-foreground">
          {settings.model} ·{" "}
          {connections.find((c) => c.id === settings.connectionId)?.name ?? "No connection"}
        </p>
      ) : (
        <>
          <div
            role="tablist"
            aria-label="Connection type"
            className="grid grid-cols-2 gap-1 border-b border-border pb-2"
          >
            {CATEGORIES.map(({ id, label, icon: Icon }) => (
              <Button
                key={id}
                role="tab"
                aria-selected={category === id}
                variant={category === id ? "secondary" : "ghost"}
                onClick={() => chooseCategory(id)}
                className="h-auto min-h-11 flex-col gap-1 px-1 py-2 text-xs"
              >
                <Icon />
                {label}
              </Button>
            ))}
          </div>
          <div className="space-y-4 pt-4">
            <ChoiceField
              label={category === "local" ? "Server" : "Provider"}
              value={connection.provider}
              options={PROVIDERS.filter((p) => p.category === category).map((p) => ({
                value: p.id,
                label: p.name,
              }))}
              onChange={chooseProvider}
            />
            {provider.keyUrl && (
              <Button asChild variant="link" size="sm" className="h-auto p-0">
                <a href={provider.keyUrl} target="_blank" rel="noopener noreferrer">
                  Get an API key
                  <ExternalLink className="size-3.5" />
                </a>
              </Button>
            )}
            {category === "local" && (
              <>
                <label className="block text-xs font-medium text-muted-foreground">
                  Base URL
                  <input
                    aria-label="Base URL"
                    className="field mt-2 text-sm"
                    value={connection.baseUrl}
                    placeholder="https://your-server.example/v1"
                    onChange={(e) =>
                      setConnection({ ...connection, baseUrl: e.target.value, verified: false })
                    }
                  />
                </label>
                <details className="text-xs text-muted-foreground">
                  <summary className="cursor-pointer">Local connection requirements</summary>
                  <p className="mt-2 leading-relaxed">
                    The server must be running on this device, with a model loaded and browser
                    access enabled. Ollama: set OLLAMA_ORIGINS to the app’s address. LM Studio:
                    enable CORS. A remote server needs an HTTPS address. Your browser may ask for
                    local-network permission.
                  </p>
                </details>
              </>
            )}
            <label className="block text-xs font-medium text-muted-foreground">
              API key {category === "local" && "(optional)"}
              <div className="relative mt-2">
                <input
                  aria-label="API key"
                  type={show ? "text" : "password"}
                  autoComplete="off"
                  className="field pr-12 text-sm"
                  value={connection.apiKey}
                  placeholder={
                    category === "local" ? "Only if your server requires one" : "Enter your API key"
                  }
                  onChange={(e) =>
                    setConnection({
                      ...connection,
                      apiKey: e.target.value.trim(),
                      auth: "key",
                      verified: false,
                    })
                  }
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute top-1/2 right-1 -translate-y-1/2"
                  title={show ? "Hide key" : "Show key"}
                  aria-label={show ? "Hide key" : "Show key"}
                  onClick={() => setShow(!show)}
                >
                  {show ? <EyeOff /> : <Eye />}
                </Button>
              </div>
            </label>
            <p className="text-xs text-muted-foreground">
              Saved on this device. Keys are excluded from backups.
            </p>
            <div className="flex items-center justify-between">
              <label htmlFor="model-search" className="text-xs font-medium text-muted-foreground">
                Model
              </label>
              <Button
                variant="ghost"
                size="sm"
                disabled={busy !== null || !connectionReady(connection)}
                onClick={discover}
              >
                {busy === "models" ? <Loader2 className="animate-spin" /> : <RefreshCw />}Refresh
                models
              </Button>
            </div>
            <div className="relative">
              <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
              <input
                id="model-search"
                placeholder="Search models"
                className="field py-2 pl-9 text-sm"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <div
              role="radiogroup"
              aria-label="Model"
              className="scroll-fade max-h-48 overflow-y-auto rounded-xl border border-border bg-secondary/40"
            >
              {models.map((model) => (
                <Button
                  key={model}
                  role="radio"
                  aria-checked={config.model === model}
                  variant="ghost"
                  className={cn(
                    "h-10 w-full justify-between rounded-none px-3",
                    config.model === model && "bg-secondary",
                  )}
                  onClick={() => setConfig({ ...config, model })}
                >
                  <span className="truncate text-xs" title={model}>
                    {model}
                  </span>
                  {config.model === model && <Check className="shrink-0 text-accent" />}
                </Button>
              ))}
              {!models.length && (
                <p className="p-3 text-xs text-muted-foreground">
                  Refresh models or enter a model ID below.
                </p>
              )}
            </div>
            <label className="block text-xs font-medium text-muted-foreground">
              Model ID
              <input
                aria-label="Model ID"
                className="field mt-2 text-sm"
                value={config.model}
                onChange={(e) => setConfig({ ...config, model: e.target.value.trim() })}
                placeholder="Exact model ID"
              />
            </label>
            <details className="border-t border-border pt-3">
              <summary className="cursor-pointer text-sm font-medium">
                Generation & personalization
              </summary>
              <div className="mt-4 space-y-4">
                <label className="block text-xs text-muted-foreground">
                  Temperature · {config.temperature}
                  <input
                    aria-label="Temperature"
                    type="range"
                    min="0"
                    max="1"
                    step="0.05"
                    value={config.temperature}
                    className="mt-2 w-full accent-accent"
                    onChange={(e) => setConfig({ ...config, temperature: Number(e.target.value) })}
                  />
                </label>
                <label className="block text-xs text-muted-foreground">
                  Maximum reply tokens
                  <input
                    aria-label="Maximum reply tokens"
                    type="number"
                    min="64"
                    max="32768"
                    className="field mt-2 text-sm"
                    value={config.maxTokens}
                    onChange={(e) =>
                      setConfig({
                        ...config,
                        maxTokens: Math.min(32768, Math.max(64, Number(e.target.value))),
                      })
                    }
                  />
                </label>
                <label className="block text-xs text-muted-foreground">
                  Extra instructions
                  <textarea
                    aria-label="Extra instructions"
                    className="field mt-2 resize-none text-sm"
                    rows={3}
                    value={config.instructions}
                    onChange={(e) => setConfig({ ...config, instructions: e.target.value })}
                  />
                </label>
              </div>
            </details>
            {error && (
              <p role="alert" className="break-words text-xs leading-relaxed text-destructive">
                {error}
              </p>
            )}
            {success && (
              <p role="status" className="break-words text-xs text-accent">
                {success}
              </p>
            )}
            <div className="flex gap-2">
              <Button
                className="flex-1"
                disabled={!config.model || !connection.baseUrl || busy !== null}
                onClick={() => {
                  try {
                    persist();
                    toast.success(
                      chatId ? "Model settings saved for this chat" : "Global model settings saved",
                    );
                  } catch (e) {
                    setError(e instanceof Error ? e.message : "Invalid settings");
                  }
                }}
              >
                <Save />
                Save settings
              </Button>
              <Button
                variant="outline"
                disabled={!config.model || !connectionReady(connection) || busy !== null}
                onClick={test}
              >
                {busy === "test" ? <Loader2 className="animate-spin" /> : <Check />}Test reply
              </Button>
            </div>
            <p className="text-xs text-muted-foreground">
              Test reply sends a short message; your provider may charge for it.
            </p>
            {connection.apiKey && (
              <Button
                variant="ghost"
                className="w-full text-destructive"
                onClick={() => {
                  const next = { ...connection, apiKey: "", verified: false };
                  setConnection(next);
                  setState((s) => ({
                    ...s,
                    connections: s.connections.map((c) => (c.id === next.id ? next : c)),
                  }));
                  toast.success("Disconnected");
                }}
              >
                Disconnect {connection.name}
              </Button>
            )}
          </div>
        </>
      )}
    </section>
  );
}
