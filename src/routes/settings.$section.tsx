import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Download, RotateCcw, Trash2, Upload, ExternalLink } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { ModelSettings } from "@/components/app/ModelSettings";
import { Avatar } from "@/components/app/Avatar";
import { FontSizeControl } from "@/components/app/FontSizeControl";
import { ChoiceField } from "@/components/app/ChoiceField";
import { confirmAction } from "@/components/app/ConfirmAction";
import { Slider } from "@/components/ui/slider";
import { DEFAULT_MODEL } from "@/lib/models";
import { downloadBackup, readBackup } from "@/lib/backup";
import { restoreConversation } from "@/lib/conversations";
import { getState, setState, useStore, defaultState } from "@/lib/store";
import { SETTINGS_SECTIONS } from "@/lib/settings-sections";
import { ACCENT_SWATCHES, type AppPreferences } from "@/lib/preferences";

export const Route = createFileRoute("/settings/$section")({
  beforeLoad: ({ params }) => {
    if (!SETTINGS_SECTIONS[params.section]) throw notFound();
  },
  head: ({ params }) => {
    const item = SETTINGS_SECTIONS[params.section];
    return {
      meta: [
        { title: `${item?.title ?? "Settings"} — msg.ai` },
        { name: "description", content: item?.description ?? "Local msg.ai settings." },
        { property: "og:title", content: `${item?.title ?? "Settings"} — msg.ai` },
        { property: "og:description", content: item?.description ?? "Local msg.ai settings." },
        { property: "og:type", content: "website" },
        { name: "twitter:card", content: "summary" },
      ],
    };
  },
  component: SettingsSection,
});
export function PreferenceToggle({
  name,
  label,
}: {
  name: "glass" | "haptics" | "sound" | "reducedMotion" | "largeText";
  label: string;
}) {
  const checked = useStore((s) => s.preferences[name]);
  return (
    <div className="flex min-h-12 items-center justify-between gap-4">
      <label htmlFor={name}>{label}</label>
      <Switch id={name} checked={checked} onCheckedChange={(value) => setPreference(name, value)} />
    </div>
  );
}
function setPreference<K extends keyof AppPreferences>(name: K, value: AppPreferences[K]) {
  setState((s) => ({ ...s, preferences: { ...s.preferences, [name]: value } }));
}
function SettingsSection() {
  const { section } = Route.useParams();
  const preferences = useStore((s) => s.preferences);
  const archived = useStore((s) => s.archived);
  const characters = useStore((s) => s.characters);
  const connections = useStore((s) => s.connections);
  const [word, setWord] = useState("");
  const [interest, setInterest] = useState("");
  const tags = [
    ...new Set([...characters.flatMap((c) => c.tags), ...preferences.interests]),
  ].sort();
  return (
    <div className="min-w-0 px-5 py-6">
      <header className="mb-5 flex items-center gap-3 pr-9">
        <Button asChild variant="ghost" size="icon">
          <Link to="/settings" aria-label="Back to settings">
            <ArrowLeft />
          </Link>
        </Button>
        <h1 className="text-lg font-semibold">{SETTINGS_SECTIONS[section]?.title}</h1>
      </header>
      {section === "models" && <ModelSettings />}
      {section === "theme" && (
        <>
          <ChoiceField
            label="App theme"
            value={preferences.theme}
            options={[
              { value: "system", label: "System" },
              { value: "dark", label: "Dark" },
              { value: "light", label: "Light" },
            ]}
            onChange={(value) => setPreference("theme", value)}
          />
          <div className="mb-4">
            <p className="mb-2 text-xs text-muted-foreground">Accent color</p>
            <div role="radiogroup" aria-label="Accent color" className="flex flex-wrap gap-3">
              {ACCENT_SWATCHES.map((swatch) => {
                const selected = (preferences.accent ?? "blue") === swatch.id;
                return (
                  <button
                    key={swatch.id}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    aria-label={swatch.label}
                    title={swatch.label}
                    onClick={() => setPreference("accent", swatch.id)}
                    className="press flex size-9 items-center justify-center rounded-full border-2 transition-transform"
                    style={{
                      backgroundColor: swatch.value,
                      borderColor: selected ? "var(--foreground)" : "transparent",
                    }}
                  >
                    {selected && <span className="size-2.5 rounded-full bg-accent-foreground" />}
                  </button>
                );
              })}
            </div>
          </div>
          <PreferenceToggle name="glass" label="Glass surfaces" />
        </>
      )}
      {section === "customization" && (
        <>
          <ChoiceField
            label="Message layout"
            value={preferences.chatLayout}
            options={[
              { value: "bubbles", label: "Bubbles" },
              { value: "plain", label: "Plain" },
            ]}
            onChange={(value) => setPreference("chatLayout", value)}
          />
          <div className="space-y-5 border-b border-border py-5">
            <div>
              <div className="mb-3 flex justify-between text-sm">
                <span id="reply-delay-label">Reply delay</span>
                <span className="text-muted-foreground">{preferences.replyDelay / 1000}s</span>
              </div>
              <Slider
                aria-labelledby="reply-delay-label"
                min={0}
                max={5000}
                step={250}
                value={[preferences.replyDelay]}
                onValueChange={([value]) => setPreference("replyDelay", value ?? 0)}
              />
            </div>
            <div>
              <div className="mb-3 flex justify-between text-sm">
                <span id="typing-speed-label">Typing animation</span>
                <span className="text-muted-foreground">
                  {preferences.typingSpeed === 0
                    ? "Instant"
                    : `${preferences.typingSpeed}ms / character`}
                </span>
              </div>
              <Slider
                aria-labelledby="typing-speed-label"
                min={0}
                max={60}
                step={3}
                value={[preferences.typingSpeed]}
                onValueChange={([value]) => setPreference("typingSpeed", value ?? 0)}
              />
            </div>
          </div>
          <div className="mt-6 space-y-3 border-y border-border py-5">
            <p
              className={
                preferences.chatLayout === "bubbles" ? "w-fit rounded-xl bg-card p-3" : "py-2"
              }
            >
              Hello. It’s good to see you.
            </p>
            <p
              className={
                preferences.chatLayout === "bubbles"
                  ? "ml-auto w-fit rounded-xl bg-bubble-user p-3"
                  : "py-2 text-right"
              }
            >
              Good to see you too.
            </p>
          </div>
        </>
      )}
      {section === "accessibility" && (
        <>
          <FontSizeControl />
          <PreferenceToggle name="reducedMotion" label="Reduce motion" />
        </>
      )}
      {section === "language" && (
        <>
          <ChoiceField
            label="App language"
            value="en"
            options={[{ value: "en", label: "English" }]}
            onChange={() => {}}
          />
        </>
      )}
      {section === "notifications" && (
        <>
          <div className="flex min-h-12 items-center justify-between">
            <label htmlFor="notifications">Reply notifications</label>
            <Switch
              id="notifications"
              checked={preferences.notifications}
              onCheckedChange={async (value) => {
                if (!value) {
                  setPreference("notifications", false);
                  return;
                }
                if (!("Notification" in window)) {
                  toast.error("Notifications are not supported by this browser.");
                  return;
                }
                const permission = await Notification.requestPermission();
                setPreference("notifications", permission === "granted");
                if (permission !== "granted")
                  toast.error("Allow notifications in your browser settings first.");
              }}
            />
          </div>
          <p className="mt-3 text-xs text-muted-foreground">
            For completed replies while the app is open in the background.
          </p>
        </>
      )}
      {section === "muted" && (
        <>
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!word.trim()) return;
              setPreference("mutedWords", [...new Set([...preferences.mutedWords, word.trim()])]);
              setWord("");
            }}
          >
            <input
              aria-label="Muted word"
              className="field min-w-0 flex-1"
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="Word or phrase"
            />
            <Button disabled={!word.trim()}>Add</Button>
          </form>
          <div className="mt-4 divide-y divide-border">
            {preferences.mutedWords.map((w) => (
              <div key={w} className="flex items-center justify-between py-2">
                <span className="break-words">{w}</span>
                <Button
                  variant="ghost"
                  size="icon"
                  title="Remove word"
                  aria-label={`Remove ${w}`}
                  onClick={() =>
                    setPreference(
                      "mutedWords",
                      preferences.mutedWords.filter((x) => x !== w),
                    )
                  }
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
          <p className="mt-4 text-xs text-muted-foreground">Hidden on your screen only.</p>
        </>
      )}
      {section === "interests" && (
        <>
          <form
            className="mb-4 flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (interest.trim())
                setPreference("interests", [
                  ...new Set([...preferences.interests, interest.trim()]),
                ]);
              setInterest("");
            }}
          >
            <input
              aria-label="Interest"
              className="field min-w-0 flex-1"
              placeholder="Add a category"
              value={interest}
              onChange={(e) => setInterest(e.target.value)}
            />
            <Button disabled={!interest.trim()}>Add</Button>
          </form>
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Button
                key={tag}
                variant={preferences.interests.includes(tag) ? "secondary" : "outline"}
                aria-pressed={preferences.interests.includes(tag)}
                onClick={() =>
                  setPreference(
                    "interests",
                    preferences.interests.includes(tag)
                      ? preferences.interests.filter((t) => t !== tag)
                      : [...preferences.interests, tag],
                  )
                }
              >
                {tag}
              </Button>
            ))}
          </div>
          {!tags.length && <p className="text-sm text-muted-foreground">No categories yet.</p>}
        </>
      )}
      {section === "archived" && (
        <>
          <div className="divide-y divide-border">
            {[...archived]
              .sort((a, b) => b.archivedAt - a.archivedAt)
              .map((c) => {
                const character = characters.find((x) => x.id === c.characterId);
                return (
                  <div key={c.id} className="flex items-center gap-3 py-3">
                    <Avatar
                      src={character?.avatar ?? ""}
                      name={character?.name ?? "?"}
                      className="size-10"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-medium">
                        {character?.name ?? "Deleted character"}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {c.messages.at(-1)?.content}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(c.archivedAt).toLocaleDateString()} · {c.messages.length} messages
                      </p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={!character}
                      aria-label={`Restore ${character?.name ?? "chat"}`}
                      title="Restore chat"
                      onClick={async () => {
                        setState((s) => restoreConversation(s, c.id));
                        toast.success("Chat restored; the current conversation was archived");
                      }}
                    >
                      <RotateCcw />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      aria-label="Delete archived chat"
                      title="Delete chat"
                      onClick={async () => {
                        if (await confirmAction("Permanently delete this archived conversation?"))
                          setState((s) => ({
                            ...s,
                            archived: s.archived.filter((x) => x.id !== c.id),
                          }));
                      }}
                    >
                      <Trash2 className="text-destructive" />
                    </Button>
                  </div>
                );
              })}
          </div>
          {!archived.length && (
            <p className="text-sm text-muted-foreground">No archived chats yet.</p>
          )}
        </>
      )}
      {section === "advanced" && (
        <>
          <p className="mb-4 text-sm font-medium">Saved connections</p>
          <div className="divide-y divide-border">
            {connections.map((c) => (
              <div key={c.id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p>{c.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{c.baseUrl}</p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  aria-label={`Remove ${c.name}`}
                  title="Remove connection"
                  onClick={async () => {
                    if (
                      await confirmAction(
                        `Remove ${c.name}? Chats using this connection will need a new model.`,
                      )
                    )
                      setState((s) => ({
                        ...s,
                        connections: s.connections.filter((x) => x.id !== c.id),
                      }));
                  }}
                >
                  <Trash2 />
                </Button>
              </div>
            ))}
          </div>
          <Button
            variant="outline"
            className="mt-5"
            onClick={async () => {
              if (
                await confirmAction(
                  "Reset global generation settings? Your chats and connections will remain.",
                )
              )
                setState((s) => ({
                  ...s,
                  settings: {
                    ...s.settings,
                    temperature: DEFAULT_MODEL.temperature,
                    maxTokens: DEFAULT_MODEL.maxTokens,
                    instructions: "",
                  },
                }));
            }}
          >
            <RotateCcw />
            Reset generation defaults
          </Button>
        </>
      )}
      {section === "privacy" && (
        <div className="space-y-5">
          <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">
            <p>Your content and keys stay on this device. Keys are excluded from backups.</p>
            <p>Your chosen model provider receives the messages and character details you send.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => downloadBackup(getState())}>
              <Download />
              Export backup
            </Button>
            <Button asChild variant="outline">
              <label className="cursor-pointer">
                <Upload />
                Import backup
                <input
                  type="file"
                  accept="application/json,.json"
                  className="sr-only"
                  aria-label="Import backup"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    try {
                      const next = readBackup(await file.text());
                      if (!(await confirmAction("Replace all local data with this backup?")))
                        return;
                      setState(() => next);
                      toast.success("Backup restored");
                    } catch (error) {
                      toast.error(
                        error instanceof Error ? error.message : "Backup could not be imported",
                      );
                    }
                    e.target.value = "";
                  }}
                />
              </label>
            </Button>
          </div>
          <Button
            variant="outline"
            className="text-destructive"
            onClick={async () => {
              if (
                !(await confirmAction(
                  "Erase every profile, character, persona, connection and chat on this device?",
                ))
              )
                return;
              setState(() => defaultState);
              location.href = "/";
            }}
          >
            <Trash2 />
            Erase all data
          </Button>
        </div>
      )}
      {section === "safety" && (
        <div className="space-y-4 text-sm leading-relaxed text-muted-foreground">
          <p>Characters are AI, not real people. Avoid sharing sensitive information.</p>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline">
              <Link to="/settings/$section" params={{ section: "muted" }}>
                Muted words
              </Link>
            </Button>
            <Button asChild variant="outline">
              <Link to="/settings/$section" params={{ section: "privacy" }}>
                Data & privacy
              </Link>
            </Button>
            <Button asChild variant="link">
              <a href="https://findahelpline.com/" target="_blank" rel="noopener noreferrer">
                <ExternalLink />
                Wellness resources
              </a>
            </Button>
          </div>
        </div>
      )}
      {section === "about" && (
        <div className="space-y-4">
          <p className="text-2xl font-semibold">msg.ai</p>
          <p className="text-sm text-muted-foreground">
            Character conversations with your own models.
          </p>
          <Button
            variant="outline"
            onClick={async () => {
              const report = `msg.ai diagnostics\nBrowser: ${navigator.userAgent}\nConnections: ${connections.map((c) => c.provider).join(", ")}\nCharacters: ${characters.length}\nArchived chats: ${archived.length}`;
              try {
                await navigator.clipboard.writeText(report);
                toast.success("Diagnostics copied without keys or conversation content");
              } catch {
                toast.error("Clipboard unavailable in this browser");
              }
            }}
          >
            Copy diagnostics
          </Button>
        </div>
      )}
    </div>
  );
}
