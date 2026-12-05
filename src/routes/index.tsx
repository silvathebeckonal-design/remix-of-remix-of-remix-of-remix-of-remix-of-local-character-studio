import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Search, Upload, Wand2, Heart, RefreshCw } from "lucide-react";
import { useRef, useState } from "react";
import { setPendingImport } from "@/lib/pending-import";
import { setState, useStore } from "@/lib/store";
import { Button } from "@/components/ui/button";
import { CharacterTile } from "@/components/app/CharacterRow";
import { PageTools } from "@/components/app/PageTools";
import { RepositoryBrowser } from "@/components/app/RepositoryBrowser";
import { AnimatedPanel } from "@/components/app/AnimatedPanel";
import { topicWeights, recommendationScore } from "@/lib/recommendations";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "msg.ai — Discover characters" },
      {
        name: "description",
        content: "Browse and download character cards, or chat with your saved characters.",
      },
      { property: "og:title", content: "msg.ai — Discover characters" },
      {
        property: "og:description",
        content: "Browse and download character cards, or chat with your saved characters.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Index,
});

function Index() {
  const characters = useStore((s) => s.characters);
  const chats = useStore((s) => s.chats);
  const [q, setQ] = useState("");
  const [view, setView] = useState<"discover" | "mine">("discover");
  const importRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const interests = useStore((s) => s.preferences.interests);
  const archived = useStore((s) => s.archived);
  const weights = topicWeights(interests, characters, chats, archived);
  const [refresh, setRefresh] = useState(0);
  const [pulling, setPulling] = useState(false);
  const pullStart = useRef<number | null>(null);
  const [category, setCategory] = useState("for-you");
  const categories = [...new Set([...interests, ...characters.flatMap((c) => c.tags)])];
  const filtered = characters
    .filter(
      (c) =>
        (c.name + c.tagline + c.tags.join(" ")).toLowerCase().includes(q.toLowerCase()) &&
        (category === "all" ||
          category === "new" ||
          (category === "for-you" ? true : c.tags.includes(category))),
    )
    .sort((a, b) =>
      category === "new"
        ? b.createdAt - a.createdAt
        : category === "for-you"
          ? recommendationScore(b, weights) - recommendationScore(a, weights)
          : 0,
    );

  return (
    <div
      className="reference-page mx-auto max-w-5xl px-4 pt-6 md:px-8 md:pt-8"
      onTouchStart={(event) => {
        const touch = event.touches[0];
        pullStart.current =
          window.scrollY <= 0 && touch && touch.clientY < 150 ? touch.clientY : null;
      }}
      onTouchMove={(event) => {
        const touch = event.touches[0];
        if (pullStart.current !== null && touch) setPulling(touch.clientY - pullStart.current > 65);
      }}
      onTouchEnd={() => {
        if (pulling) setRefresh((value) => value + 1);
        pullStart.current = null;
        setPulling(false);
      }}
      onTouchCancel={() => {
        pullStart.current = null;
        setPulling(false);
      }}
    >
      <div className="pull-refresh" data-pulling={pulling} aria-live="polite">
        {pulling && <RefreshCw className="size-5 text-accent" aria-label="Release to refresh" />}
      </div>
      <div className="reference-header mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="text-2xl font-semibold">(msg.ai)</h1>
        <PageTools />
      </div>

      <div className="relative mb-4">
        <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
        <input
          value={q}
          onChange={(event) => setQ(event.target.value)}
          placeholder={view === "discover" ? "Search character cards" : "Search your characters"}
          aria-label="Search"
          className="field glass-surface h-11 rounded-full pl-12 text-base"
        />
      </div>
      <div role="tablist" aria-label="Character library" className="mb-4 flex gap-2">
        <Button
          role="tab"
          aria-selected={view === "discover"}
          variant={view === "discover" ? "default" : "outline"}
          size="sm"
          className="filter-pill"
          onClick={() => setView("discover")}
        >
          Discover
        </Button>
        <Button
          role="tab"
          aria-selected={view === "mine"}
          variant={view === "mine" ? "default" : "outline"}
          size="sm"
          className="filter-pill"
          onClick={() => setView("mine")}
        >
          My characters
        </Button>
      </div>

      <AnimatedPanel panelKey={`${view}:${category}`}>
        {view === "discover" ? (
          <RepositoryBrowser query={q.trim()} refresh={refresh} weights={weights} />
        ) : (
          <>
            <div
              role="tablist"
              aria-label="Character categories"
              className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1"
            >
              {[
                ["for-you", "For You"],
                ["all", "All"],
                ["new", "New"],
                ...categories.map((c) => [c, c]),
              ].map(
                ([id, label]) =>
                  id && (
                    <Button
                      key={id}
                      role="tab"
                      aria-selected={category === id}
                      variant={category === id ? "default" : "outline"}
                      size="sm"
                      className="filter-pill shrink-0"
                      onClick={() => setCategory(id)}
                    >
                      {label}
                    </Button>
                  ),
              )}
            </div>
            {characters.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-10 text-center">
                <div className="mb-4 flex size-16 items-center justify-center rounded-2xl bg-secondary">
                  <Wand2 className="size-8" />
                </div>
                <h2 className="text-lg font-semibold">No saved characters</h2>
                <div className="mt-5 flex flex-wrap justify-center gap-3">
                  <Button asChild>
                    <Link to="/create">Create</Link>
                  </Button>
                  <Button variant="outline" onClick={() => importRef.current?.click()}>
                    <Upload /> Import
                  </Button>
                  <input
                    ref={importRef}
                    type="file"
                    accept=".png,.json,image/png,application/json"
                    className="sr-only"
                    aria-label="Character card file"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (!file) return;
                      setPendingImport(file);
                      void navigate({ to: "/create", search: { import: true } });
                    }}
                  />
                </div>
              </div>
            ) : (
              <section>
                <div className="discovery-grid grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-3 xl:grid-cols-4">
                  {filtered.map((c, i) => (
                    <CharacterTile
                      key={c.id}
                      c={c}
                      index={i}
                      chats={chats[c.id]?.messages.length ?? 0}
                      action={
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={c.liked ? `Unlike ${c.name}` : `Like ${c.name}`}
                          title={c.liked ? "Unlike" : "Like"}
                          onClick={() =>
                            setState((s) => ({
                              ...s,
                              characters: s.characters.map((x) =>
                                x.id === c.id ? { ...x, liked: !x.liked } : x,
                              ),
                            }))
                          }
                        >
                          <Heart className={c.liked ? "fill-accent text-accent" : ""} />
                        </Button>
                      }
                    />
                  ))}
                </div>
                {!filtered.length && (
                  <p className="py-6 text-sm text-muted-foreground">No characters found.</p>
                )}
              </section>
            )}
          </>
        )}
      </AnimatedPanel>
    </div>
  );
}
