import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { filterLibrary, type LibraryFilter } from "@/lib/library";
import { Avatar } from "@/components/app/Avatar";
import { Button } from "@/components/ui/button";
import { LongPressActions } from "@/components/app/LongPressActions";
import { PageTools } from "@/components/app/PageTools";
import { cn } from "@/lib/utils";
export const Route = createFileRoute("/chats")({
  head: () => ({
    meta: [
      { title: "Chats & gallery — msg.ai" },
      {
        name: "description",
        content: "Browse your recent chats, liked characters and local gallery.",
      },
      { property: "og:title", content: "Chats & gallery — msg.ai" },
      {
        property: "og:description",
        content: "Browse your recent chats, liked characters and local gallery.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Chats,
});
function Chats() {
  const characters = useStore((s) => s.characters);
  const chats = useStore((s) => s.chats);
  const [view, setView] = useState<"chats" | "gallery">("chats");
  const [filter, setFilter] = useState<LibraryFilter>("recent");
  const [q, setQ] = useState("");
  const [searching, setSearching] = useState(false);
  const list = filterLibrary(characters, chats, filter, q);
  return (
    <div className="reference-page mx-auto max-w-2xl px-4 pt-6">
      <div
        role="tablist"
        aria-label="Library view"
        className="reference-header mb-5 flex items-center gap-5"
      >
        <Button
          role="tab"
          aria-selected={view === "chats"}
          variant="ghost"
          className={cn(
            "h-11 rounded-none px-0 text-xl font-semibold",
            view === "chats" ? "text-foreground" : "text-muted-foreground",
          )}
          onClick={() => setView("chats")}
        >
          Chats
        </Button>
        <Button
          role="tab"
          aria-selected={view === "gallery"}
          variant="ghost"
          className={cn(
            "h-11 rounded-none px-0 text-xl font-semibold",
            view === "gallery" ? "text-foreground" : "text-muted-foreground",
          )}
          onClick={() => setView("gallery")}
        >
          Gallery
        </Button>
        <div className="ml-auto">
          <PageTools onSearch={() => setSearching((v) => !v)} />
        </div>
      </div>
      {searching && (
        <div className="relative mb-4">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Search chats"
            className="field glass-surface h-11 rounded-full pl-9 text-sm"
            placeholder="Search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            autoFocus
          />
        </div>
      )}
      <div role="tablist" aria-label="Character filter" className="mb-5 flex gap-2">
        {(
          [
            ["recent", "Recent chats"],
            ["liked", "Liked"],
          ] as const
        ).map(([id, label]) => (
          <Button
            key={id}
            role="tab"
            aria-selected={filter === id}
            variant={filter === id ? "default" : "outline"}
            size="sm"
            className="filter-pill"
            onClick={() => setFilter(id)}
          >
            {label}
          </Button>
        ))}
      </div>
      {!list.length && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {q
            ? "No matches."
            : filter === "liked"
              ? "No liked characters yet."
              : filter === "mine"
                ? "No characters created yet."
                : "No conversations yet."}
        </p>
      )}
      <div className={view === "gallery" ? "grid grid-cols-2 gap-3 sm:grid-cols-3" : "space-y-1"}>
        {list.map((c) => {
          return (
            <LongPressActions
              key={c.id}
              c={c}
              className={cn(
                "relative min-w-0",
                view === "gallery"
                  ? "overflow-hidden rounded-2xl bg-card"
                  : "flex items-center gap-2 py-2",
              )}
            >
              <Link
                to="/chat/$id"
                params={{ id: c.id }}
                className={
                  view === "gallery" ? "block p-2.5" : "flex min-w-0 flex-1 items-center gap-4"
                }
              >
                <Avatar
                  src={c.avatar}
                  name={c.name}
                  className={
                    view === "gallery"
                      ? "aspect-square h-auto w-full rounded-xl text-3xl"
                      : "size-14 shrink-0 rounded-2xl text-base"
                  }
                />
                <div className={cn("min-w-0", view === "gallery" && "mt-1.5")}>
                  <p className="truncate text-base font-medium">{c.name}</p>
                  {view === "chats" && <p className="mt-0.5 truncate text-sm text-muted-foreground">{chats[c.id]?.messages.at(-1)?.content ?? c.tagline}</p>}
                  {view === "gallery" && (
                    <p className="line-clamp-2 text-xs text-muted-foreground">{c.tagline}</p>
                  )}
                </div>
              </Link>
            </LongPressActions>
          );
        })}
      </div>
    </div>
  );
}
