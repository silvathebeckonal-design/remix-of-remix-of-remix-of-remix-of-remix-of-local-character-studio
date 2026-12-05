import { createFileRoute, Link } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/app/Avatar";
import { LongPressActions } from "@/components/app/LongPressActions";
import { PageTools } from "@/components/app/PageTools";
import { Button } from "@/components/ui/button";
import { filterLibrary } from "@/lib/library";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { AnimatedPanel } from "@/components/app/AnimatedPanel";

export const Route = createFileRoute("/chats")({
  head: () => ({
    meta: [
      { title: "Chats — msg.ai" },
      { name: "description", content: "Browse your conversations and character gallery." },
      { property: "og:title", content: "Chats — msg.ai" },
      { property: "og:description", content: "Browse your conversations and character gallery." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Chats,
});

function Chats() {
  const characters = useStore((state) => state.characters);
  const chats = useStore((state) => state.chats);
  const [view, setView] = useState<"chats" | "gallery">("chats");
  const [query, setQuery] = useState("");
  const [searching, setSearching] = useState(false);
  const list = filterLibrary(characters, chats, "recent", query);

  return (
    <div className="reference-page mx-auto max-w-2xl px-4 pt-6 md:pt-8">
      <div className="reference-header mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="text-2xl font-semibold">Chats</h1>
        <PageTools onSearch={() => setSearching((visible) => !visible)} />
      </div>
      <div role="tablist" aria-label="Library view" className="mb-5 flex gap-2">
        {(["chats", "gallery"] as const).map((item) => (
          <Button
            key={item}
            role="tab"
            aria-selected={view === item}
            variant={view === item ? "default" : "outline"}
            size="sm"
            className="filter-pill capitalize"
            onClick={() => setView(item)}
          >
            {item}
          </Button>
        ))}
      </div>
      {searching && (
        <div className="relative mb-4">
          <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Search chats"
            className="field glass-surface h-11 rounded-full pl-11"
            placeholder="Search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoFocus
          />
        </div>
      )}
      {!list.length && (
        <p className="py-8 text-center text-sm text-muted-foreground">
          {query ? "No matches." : "No conversations yet."}
        </p>
      )}
      <AnimatedPanel panelKey={view}>
        <div className={view === "gallery" ? "grid grid-cols-2 gap-3 sm:grid-cols-3" : "space-y-1"}>
          {list.map((character) => (
            <LongPressActions
              key={character.id}
              c={character}
              className={cn(
                "relative min-w-0",
                view === "gallery"
                  ? "overflow-hidden rounded-2xl bg-card"
                  : "flex items-center gap-2 py-2",
              )}
            >
              <Link
                to="/chat/$id"
                params={{ id: character.id }}
                className={
                  view === "gallery" ? "block p-2.5" : "flex min-w-0 flex-1 items-center gap-4"
                }
              >
                <Avatar
                  src={character.avatar}
                  name={character.name}
                  className={
                    view === "gallery"
                      ? "aspect-square h-auto w-full rounded-xl text-3xl"
                      : "size-14 shrink-0 rounded-2xl text-base"
                  }
                />
                <div className={cn("min-w-0", view === "gallery" && "mt-1.5")}>
                  <p className="truncate text-base font-medium">{character.name}</p>
                  {view === "chats" && (
                    <p className="mt-0.5 truncate text-sm text-muted-foreground">
                      {chats[character.id]?.messages.at(-1)?.content ?? character.tagline}
                    </p>
                  )}
                  {view === "gallery" && (
                    <p className="line-clamp-2 text-xs text-muted-foreground">
                      {character.tagline}
                    </p>
                  )}
                </div>
              </Link>
            </LongPressActions>
          ))}
        </div>
      </AnimatedPanel>
    </div>
  );
}
