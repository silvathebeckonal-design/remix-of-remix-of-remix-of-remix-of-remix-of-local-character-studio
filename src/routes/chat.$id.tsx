import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowUp,
  Archive,
  Bookmark,
  Copy,
  FastForward,
  Heart,
  ImagePlus,
  MoreHorizontal,
  Pencil,
  RotateCcw,
  Settings2,
  Square,
  SquarePen,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import {
  emptyChat,
  getState,
  resizeImage,
  setState,
  uid,
  useHydrated,
  useStore,
  type Chat,
  type Message,
} from "@/lib/store";
import { buildMessages, fillVars } from "@/lib/prompt";
import { streamReply } from "@/lib/openai";
import { connectionReady, resolveModel } from "@/lib/models";
import { startNewConversation, restoreConversation } from "@/lib/conversations";
import { maskMutedWords } from "@/lib/preferences";
import { prepareFeedback, replyFeedback } from "@/lib/feedback";
import {
  Conversation,
  ConversationContent,
  ConversationScrollButton,
} from "@/components/ai-elements/conversation";
import {
  Message as ChatMessage,
  MessageContent,
  MessageResponse,
} from "@/components/ai-elements/message";
import {
  PromptInput,
  PromptInputTextarea,
  PromptInputFooter,
  PromptInputSubmit,
} from "@/components/ai-elements/prompt-input";
import { Shimmer } from "@/components/ai-elements/shimmer";
import { Avatar } from "@/components/app/Avatar";
import { ModelSettings } from "@/components/app/ModelSettings";
import { PersonaPicker } from "@/components/app/PersonaPicker";
import { autoPair, pairInput } from "@/lib/autopair";
import { presentReply, shouldRegenerateSwipe } from "@/lib/chat-presentation";
import { confirmAction } from "@/components/app/ConfirmAction";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/chat/$id")({
  head: () => ({
    meta: [
      { title: "Chat — msg.ai" },
      {
        name: "description",
        content: "Conversations with your local characters and chosen model.",
      },
      { property: "og:title", content: "Chat — msg.ai" },
      {
        property: "og:description",
        content: "Conversations with your local characters and chosen model.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ChatPage,
});
function Rich({ text }: { text: string }) {
  const words = useStore((s) => s.preferences.mutedWords);
  return (
    <MessageResponse className="[&_em]:text-foreground/85">
      {maskMutedWords(text, words)}
    </MessageResponse>
  );
}
function updateChat(id: string, fn: (c: Chat) => Chat) {
  setState((s) => ({
    ...s,
    chats: { ...s.chats, [id]: { ...fn(s.chats[id] ?? emptyChat()), updatedAt: Date.now() } },
  }));
}
function ChatPage() {
  const { id } = Route.useParams();
  const hydrated = useHydrated();
  const character = useStore((s) => s.characters.find((c) => c.id === id));
  const chat = useStore((s) => s.chats[id]);
  const profile = useStore((s) => s.profile);
  const personas = useStore((s) => s.personas);
  const defaultPersonaId = useStore((s) => s.defaultPersonaId);
  const settings = useStore((s) => s.settings);
  const preferences = useStore((s) => s.preferences);
  const archived = useStore((s) => s.archived);
  const persona = personas.find((p) => p.id === (chat?.personaId ?? defaultPersonaId)) ?? profile;
  const config = resolveModel(settings, chat?.modelConfig);
  const [input, setInput] = useState("");
  const [streaming, setStreaming] = useState<string | null>(null);
  const [panel, setPanel] = useState<"options" | "memory" | "model" | "persona" | "history" | null>(
    null,
  );
  const [editing, setEditing] = useState<Message | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const taRef = useRef<HTMLTextAreaElement>(null);
  const swipeStart = useRef<{ x: number; y: number } | null>(null);
  const [swipeOffset, setSwipeOffset] = useState(0);
  const userName = persona?.name || "User";
  useEffect(() => {
    if (!character || chat) return;
    updateChat(id, (c) => ({
      ...c,
      messages: character.greeting
        ? [
            {
              id: uid(),
              role: "assistant",
              content: fillVars(character.greeting, character.name, userName),
              ts: Date.now(),
            },
          ]
        : [],
    }));
  }, [character, chat, id, userName]);
  useEffect(() => {
    if (hydrated && !panel && !editing) taRef.current?.focus();
  }, [hydrated, id, panel, editing]);
  useEffect(
    () => () => {
      abortRef.current?.abort();
    },
    [id],
  );
  function ready() {
    const s = getState();
    const selected = resolveModel(s.settings, s.chats[id]?.modelConfig);
    if (
      !connectionReady(s.connections.find((c) => c.id === selected.connectionId)) ||
      !selected.model
    ) {
      toast.error("Choose a model connection first");
      setPanel("model");
      return false;
    }
    return true;
  }
  async function generate(history: Message[]) {
    if (abortRef.current) return;
    const state = getState();
    const current = state.chats[id];
    const selected = resolveModel(state.settings, current?.modelConfig);
    const connection = state.connections.find((c) => c.id === selected.connectionId);
    if (!character || !connection || !connectionReady(connection)) return;
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setStreaming("");
    let out = "";
    try {
      await streamReply({
        connection,
        config: selected,
        messages: buildMessages(character, persona, history, current?.memory ?? ""),
        onToken: (t) => {
          out += t;
        },
        signal: ctrl.signal,
      });
      await presentReply(
        out,
        state.preferences.replyDelay,
        state.preferences.reducedMotion ? 0 : state.preferences.typingSpeed,
        ctrl.signal,
        setStreaming,
      );
      if (out.trim()) replyFeedback(state.preferences, character.name);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        toast.error(error instanceof Error ? error.message : "Reply failed");
    }
    if (out.trim())
      updateChat(id, (c) => ({
        ...c,
        messages: [...history, { id: uid(), role: "assistant", content: out, ts: Date.now() }],
      }));
    setStreaming(null);
    abortRef.current = null;
    taRef.current?.focus();
  }
  function send() {
    const text = input.trim();
    if (streaming !== null || !ready()) return;
    prepareFeedback(preferences);
    if (!text) {
      void generate(chat?.messages ?? []);
      return;
    }
    const history = [
      ...(chat?.messages ?? []),
      { id: uid(), role: "user" as const, content: text, ts: Date.now() },
    ];
    updateChat(id, (c) => ({ ...c, messages: history }));
    setInput("");
    void generate(history);
  }
  function regenerate() {
    const messages = chat?.messages ?? [];
    const last = messages.at(-1);
    if (streaming !== null || last?.role !== "assistant" || messages.length < 2 || !ready()) return;
    prepareFeedback(preferences);
    void generate(messages.slice(0, -1));
  }
  if (!hydrated) return <div className="h-dvh" />;
  if (!character)
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-4">
        <p className="text-muted-foreground">This character doesn’t exist on this device.</p>
        <Button asChild>
          <Link to="/">Go home</Link>
        </Button>
      </div>
    );
  const messages = chat?.messages ?? [];
  function newChat() {
    if (streaming !== null || !character) return;
    setState((s) => startNewConversation(s, id));
    if (character.greeting)
      updateChat(id, (c) => ({
        ...c,
        messages: [
          {
            id: uid(),
            role: "assistant",
            content: fillVars(character.greeting, character.name, userName),
            ts: Date.now(),
          },
        ],
      }));
    setPanel(null);
    toast.success("New chat started; previous chat archived");
  }
  return (
    <div
      className={cn(
        "relative flex h-dvh flex-col bg-background bg-cover bg-center",
        preferences.chatLayout === "plain" && "chat-plain",
      )}
      style={chat?.wallpaper ? { backgroundImage: `url(${chat.wallpaper})` } : undefined}
    >
      {chat?.wallpaper && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 bg-background/70" />
      )}
      <header className="chat-header glass-surface absolute inset-x-0 top-0 z-10 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 border px-2 py-2">
        <Button asChild variant="ghost" size="icon">
          <Link to="/chats" aria-label="Back to chats">
            <ArrowLeft />
          </Link>
        </Button>
        <Button
          variant="ghost"
          className="h-auto min-w-0 justify-start gap-2 px-1 text-left"
          onClick={() => setPanel("options")}
        >
          <Avatar src={character.avatar} name={character.name} className="size-9 rounded-xl" />
          <div className="min-w-0">
            <p className="truncate text-base font-semibold">{character.name}</p>
          </div>
        </Button>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Model settings"
          title="Model settings"
          onClick={() => setPanel("model")}
        >
          <Settings2 />
        </Button>
      </header>
      <Conversation
        key={id}
        initial={preferences.reducedMotion ? "instant" : "smooth"}
        resize={preferences.reducedMotion ? "instant" : "smooth"}
      >
        <ConversationContent
          scrollClassName="chat-scroll-fade"
          className="mx-auto w-full max-w-3xl gap-4 px-3 pt-20 pb-40 md:px-6"
        >
          <div className="flex flex-col items-center py-5 text-center">
            <Avatar
              src={character.avatar}
              name={character.name}
              className="size-16 rounded-xl text-2xl"
            />
            <p className="mt-2 text-base font-semibold">{character.name}</p>
            <p className="max-w-sm text-xs text-muted-foreground">{character.tagline}</p>
          </div>
          {messages.map((m, i) => (
            <ChatMessage
              key={m.id}
              from={m.role}
              className={cn(
                "max-w-full flex-row items-start gap-2",
                m.role === "user" && "flex-row-reverse justify-start",
                m.role === "assistant" && i === messages.length - 1 && "assistant-swipe",
              )}
              style={
                m.role === "assistant" && i === messages.length - 1
                  ? {
                      transform: `translateX(${swipeOffset}px)`,
                      transition: swipeStart.current ? "none" : "transform 220ms ease-out",
                    }
                  : undefined
              }
              onPointerDown={(event) => {
                if (
                  m.role !== "assistant" ||
                  i !== messages.length - 1 ||
                  i === 0 ||
                  streaming !== null ||
                  (event.target instanceof Element &&
                    event.target.closest("button,a,input,textarea"))
                )
                  return;
                swipeStart.current = { x: event.clientX, y: event.clientY };
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
              onPointerMove={(event) => {
                const start = swipeStart.current;
                if (!start || m.role !== "assistant" || i !== messages.length - 1) return;
                const dx = event.clientX - start.x,
                  dy = event.clientY - start.y;
                if (Math.abs(dy) > Math.abs(dx) && Math.abs(dy) > 12) {
                  swipeStart.current = null;
                  setSwipeOffset(0);
                  return;
                }
                setSwipeOffset(Math.max(0, Math.min(120, dx)));
              }}
              onPointerUp={(event) => {
                const start = swipeStart.current;
                swipeStart.current = null;
                setSwipeOffset(0);
                if (
                  start &&
                  shouldRegenerateSwipe(event.clientX - start.x, event.clientY - start.y)
                )
                  regenerate();
              }}
              onPointerCancel={() => {
                swipeStart.current = null;
                setSwipeOffset(0);
              }}
            >
              <Avatar
                src={m.role === "user" ? (persona?.avatar ?? "") : character.avatar}
                name={m.role === "user" ? userName : character.name}
                className={cn("size-7 shrink-0 text-xs", m.role === "assistant" && "rounded-xl")}
              />
              <div className="min-w-0 max-w-[85%]">
                <MessageContent
                  className={cn(
                    "message-bubble w-full px-4 py-3 whitespace-pre-wrap",
                    m.role === "user"
                      ? "group-[.is-user]:bg-bubble-user group-[.is-user]:text-foreground group-[.is-user]:rounded-3xl"
                      : "bg-card",
                  )}
                >
                  <Rich text={m.content} />
                </MessageContent>
                <div
                  className={cn("mt-1 flex items-center gap-1", m.role === "user" && "justify-end")}
                >
                  {i === messages.length - 1 && m.role === "assistant" && i > 0 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      disabled={streaming !== null}
                      aria-label="Regenerate"
                      title="Regenerate"
                      onClick={regenerate}
                    >
                      <RotateCcw className="size-3.5" />
                    </Button>
                  )}
                  {i === messages.length - 1 && m.role === "user" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs"
                      disabled={streaming !== null}
                      onClick={() => {
                        if (ready()) void generate(messages);
                      }}
                    >
                      Retry reply
                    </Button>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-7"
                        disabled={streaming !== null}
                        aria-label={`Message options ${i + 1}`}
                        title="Message options"
                      >
                        <MoreHorizontal className="size-3.5" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem
                        onSelect={async () => {
                          try {
                            await navigator.clipboard.writeText(m.content);
                            toast.success("Message copied");
                          } catch {
                            toast.error("Clipboard unavailable");
                          }
                        }}
                      >
                        <Copy />
                        Copy
                      </DropdownMenuItem>
                      <DropdownMenuItem onSelect={() => setEditing(m)}>
                        <Pencil />
                        Edit message
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={() => {
                          updateChat(id, (c) => ({
                            ...c,
                            memory: [c.memory, m.content].filter(Boolean).join("\n\n"),
                          }));
                          toast.success("Pinned to memory");
                        }}
                      >
                        <Bookmark />
                        Pin to memory
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onSelect={async () => {
                          if (await confirmAction("Remove every message after this one?"))
                            updateChat(id, (c) => ({ ...c, messages: c.messages.slice(0, i + 1) }));
                        }}
                      >
                        <RotateCcw />
                        Rewind here
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="text-destructive"
                        onSelect={async () => {
                          if (await confirmAction("Delete this message?"))
                            updateChat(id, (c) => ({
                              ...c,
                              messages: c.messages.filter((x) => x.id !== m.id),
                            }));
                        }}
                      >
                        <Trash2 />
                        Delete
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </div>
            </ChatMessage>
          ))}
          {streaming !== null && (
            <ChatMessage from="assistant" className="max-w-full flex-row items-start gap-2">
              <Avatar
                src={character.avatar}
                name={character.name}
                className="size-7 shrink-0 rounded-xl"
              />
              <MessageContent className="message-bubble max-w-[85%] bg-card px-4 py-3 whitespace-pre-wrap">
                {streaming ? <Rich text={streaming} /> : <Shimmer>Thinking…</Shimmer>}
              </MessageContent>
            </ChatMessage>
          )}
        </ConversationContent>
        <ConversationScrollButton aria-label="Scroll to latest message" className="bottom-36" />
      </Conversation>
      <div className="absolute inset-x-0 bottom-0 z-10 mx-auto w-full max-w-3xl px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] md:px-6">
        <PromptInput
          className={cn("chat-composer", !input && "chat-composer-empty")}
          onSubmit={() => send()}
        >
          <PromptInputTextarea
            ref={taRef}
            rows={1}
            value={input}
            aria-label="Message"
            placeholder={`Message ${character.name}…`}
            className="max-h-40 min-w-0 resize-none outline-hidden"
            onChange={(e) => {
              const textarea = e.currentTarget;
              const native = e.nativeEvent as InputEvent;
              const edit = pairInput(
                input,
                textarea.value,
                textarea.selectionStart,
                native.inputType ?? "",
              );
              setInput(edit?.value ?? textarea.value);
              if (edit)
                requestAnimationFrame(() => textarea.setSelectionRange(edit.cursor, edit.cursor));
            }}
            onKeyDown={(e) => {
              if (e.nativeEvent.isComposing || e.ctrlKey || e.metaKey || e.altKey) return;
              const t = e.currentTarget;
              const next = autoPair(t.value, t.selectionStart, t.selectionEnd, e.key);
              if (!next) return;
              e.preventDefault();
              setInput(next.value);
              requestAnimationFrame(() => t.setSelectionRange(next.cursor, next.cursor));
            }}
          />
          <PromptInputFooter>
            <Button
              variant="ghost"
              size="icon"
              aria-label="Chat options"
              title="Chat options"
              onClick={() => setPanel("options")}
            >
              <Avatar src={persona?.avatar ?? ""} name={userName} className="size-7 text-xs" />
            </Button>
            <PromptInputSubmit
              className="rounded-full"
              aria-label={streaming !== null ? "Stop" : input.trim() ? "Send" : "Continue"}
              title={streaming !== null ? "Stop" : input.trim() ? "Send" : "Continue"}
              status={streaming !== null ? (streaming ? "streaming" : "submitted") : "ready"}
              onStop={() => abortRef.current?.abort()}
            >
              {streaming !== null ? <Square /> : input.trim() ? <ArrowUp /> : <FastForward />}
            </PromptInputSubmit>
          </PromptInputFooter>
        </PromptInput>
        <div className="mt-1 flex items-center justify-between gap-2">
          <p className="text-[10px] text-muted-foreground">AI characters are not real people.</p>
          <Button
            variant="ghost"
            className="h-6 max-w-[60%] min-w-0 gap-1 px-1 text-[10px] text-muted-foreground"
            onClick={() => setPanel("model")}
          >
            <Settings2 className="size-3 shrink-0" />
            <span className="truncate">{config.model || "Choose model"}</span>
          </Button>
        </div>
      </div>
      <Dialog
        open={panel !== null}
        onOpenChange={(open) => {
          if (!open) setPanel(null);
        }}
      >
        <DialogContent className="max-w-xl p-4 pt-6">
          <DialogTitle>
            {panel === "options"
              ? character.name
              : panel === "model"
                ? "Model connection"
                : panel === "persona"
                  ? "Persona"
                  : panel === "history"
                    ? "Chat history"
                    : "Pinned memory"}
          </DialogTitle>
          <DialogDescription className="sr-only">Settings for this conversation</DialogDescription>
          {panel === "options" && (
            <>
              <div className="flex items-center gap-3">
                <Avatar
                  src={character.avatar}
                  name={character.name}
                  className="size-11 rounded-xl"
                />
                <p className="min-w-0 flex-1 truncate text-sm text-muted-foreground">
                  {character.tagline}
                </p>
                <Button
                  variant="ghost"
                  size="icon"
                  title={character.liked ? "Unlike" : "Like"}
                  aria-label={character.liked ? "Unlike character" : "Like character"}
                  aria-pressed={Boolean(character.liked)}
                  onClick={() =>
                    setState((s) => ({
                      ...s,
                      characters: s.characters.map((c) =>
                        c.id === id ? { ...c, liked: !c.liked } : c,
                      ),
                    }))
                  }
                >
                  <Heart className={character.liked ? "fill-accent text-accent" : ""} />
                </Button>
                <Button asChild variant="ghost" size="icon">
                  <Link to="/create" search={{ edit: id }} aria-label="Edit character">
                    <Pencil />
                  </Link>
                </Button>
              </div>
              <div className="chat-option-grid grid grid-cols-3 gap-2">
                {(
                  [
                    { label: "Memory", icon: Bookmark, onClick: () => setPanel("memory") },
                    { label: "New chat", icon: SquarePen, onClick: newChat },
                    { label: "History", icon: Archive, onClick: () => setPanel("history") },
                    { label: "Persona", icon: Users, onClick: () => setPanel("persona") },
                    { label: "Model", icon: Settings2, onClick: () => setPanel("model") },
                  ] as const
                ).map(({ label, icon: Icon, onClick }) => (
                  <Button
                    key={label}
                    variant="secondary"
                    className="flex-col whitespace-normal"
                    disabled={streaming !== null}
                    onClick={onClick}
                  >
                    <span className="font-semibold">{label}</span>
                    <Icon />
                  </Button>
                ))}
                <Button asChild variant="secondary" className="flex-col">
                  <label className="cursor-pointer">
                    <span className="font-semibold">Wallpaper</span>
                    <ImagePlus />
                    <input
                      type="file"
                      accept="image/*"
                      className="sr-only"
                      aria-label="Wallpaper"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (f) {
                          const wallpaper = await resizeImage(f, 1280);
                          updateChat(id, (c) => ({ ...c, wallpaper }));
                          toast.success("Wallpaper updated");
                        }
                      }}
                    />
                  </label>
                </Button>
              </div>
              {chat?.wallpaper && (
                <Button
                  variant="ghost"
                  onClick={() => updateChat(id, (c) => ({ ...c, wallpaper: "" }))}
                >
                  <X />
                  Clear wallpaper
                </Button>
              )}
            </>
          )}
          {panel === "model" && <ModelSettings key={id} chatId={id} />}
          {panel === "persona" && <PersonaPicker chatId={id} />}
          {panel === "memory" && (
            <label className="text-xs text-muted-foreground">
              Always included with this character’s messages
              <textarea
                aria-label="Pinned memory"
                rows={6}
                className="field mt-3 resize-none text-sm"
                value={chat?.memory ?? ""}
                onChange={(e) => updateChat(id, (c) => ({ ...c, memory: e.target.value }))}
              />
            </label>
          )}
          {panel === "history" && (
            <div className="divide-y divide-border">
              {archived
                .filter((c) => c.characterId === id)
                .map((c) => (
                  <div key={c.id} className="flex items-center gap-3 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-xs text-muted-foreground">
                        {new Date(c.archivedAt).toLocaleString()}
                      </p>
                      <p className="truncate">{c.messages.at(-1)?.content}</p>
                    </div>
                    <Button
                      variant="outline"
                      onClick={() => {
                        setState((s) => restoreConversation(s, c.id));
                        setPanel(null);
                        toast.success("Conversation restored");
                      }}
                    >
                      Restore
                    </Button>
                  </div>
                ))}
              {!archived.some((c) => c.characterId === id) && (
                <p className="py-4 text-sm text-muted-foreground">No previous conversations yet.</p>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
      <Dialog
        open={editing !== null}
        onOpenChange={(open) => {
          if (!open) setEditing(null);
        }}
      >
        <DialogContent>
          <DialogTitle>Edit message</DialogTitle>
          <DialogDescription className="sr-only">Update the saved message</DialogDescription>
          {editing && (
            <>
              <textarea
                aria-label="Edit message text"
                rows={6}
                className="field"
                value={editing.content}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
              />
              <Button
                disabled={!editing.content.trim()}
                onClick={() => {
                  const next = editing;
                  updateChat(id, (c) => ({
                    ...c,
                    messages: c.messages.map((m) => (m.id === next.id ? next : m)),
                  }));
                  setEditing(null);
                }}
              >
                Save message
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
