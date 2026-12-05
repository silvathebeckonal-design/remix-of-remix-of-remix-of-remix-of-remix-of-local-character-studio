import { useEffect, useRef, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { Download, Plus, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { browseRepository, downloadRepositoryCard } from "@/lib/repositories.functions";
import {
  BUILT_IN_REPOSITORIES,
  downloadCustomCard,
  fetchCustomRepository,
  repositoryName,
  validRepositoryUrl,
  type RemoteCard,
} from "@/lib/repositories";
import { downloadChub, searchChub } from "@/lib/chub";
import { getState, resizeImage, setState, uid, useStore, type Character } from "@/lib/store";
import { Avatar } from "./Avatar";
import { confirmAction } from "./ConfirmAction";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { RemoteCardActions } from "./RemoteCardActions";
import { AnimatedPanel } from "./AnimatedPanel";
import { recommendationScore } from "@/lib/recommendations";

export function RepositoryBrowser({
  query,
  refresh = 0,
  weights = new Map<string, number>(),
}: {
  query: string;
  refresh?: number;
  weights?: Map<string, number>;
}) {
  const repositories = useStore((s) => s.repositories);
  const navigate = useNavigate();
  const browse = useServerFn(browseRepository);
  const download = useServerFn(downloadRepositoryCard);
  const [source, setSource] = useState("all");
  const [cards, setCards] = useState<RemoteCard[]>([]);
  const [errors, setErrors] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [opening, setOpening] = useState("");
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [reload, setReload] = useState(0);
  const request = useRef(0);
  const recommendationTopic = query ? "" : ([...weights].sort((a, b) => b[1] - a[1])[0]?.[0] ?? "");

  useEffect(() => {
    const current = ++request.current;
    const timer = window.setTimeout(
      () => {
        setLoading(true);
        setErrors([]);
        const selected =
          source === "all"
            ? [
                ...BUILT_IN_REPOSITORIES.map((repo) => ({ ...repo, custom: false })),
                ...repositories.map((repo) => ({ ...repo, custom: true })),
              ]
            : [
                ...BUILT_IN_REPOSITORIES.filter((repo) => repo.id === source).map((repo) => ({
                  ...repo,
                  custom: false,
                })),
                ...repositories
                  .filter((repo) => repo.id === source)
                  .map((repo) => ({ ...repo, custom: true })),
              ];
        void Promise.allSettled(
          selected.map(async (repo) => {
            if ("url" in repo) {
              const result = await fetchCustomRepository(repo);
              const needle = query.toLowerCase();
              return result.filter((card) =>
                `${card.name} ${card.tagline} ${card.tags.join(" ")}`
                  .toLowerCase()
                  .includes(needle),
              );
            }
            if (repo.id === "chub") return searchChub(query);
            if (repo.id === "risu" || repo.id === "character-tavern" || repo.id === "wyvern") {
              const result = await browse({ data: { source: repo.id, query, page: 1 } });
              if (!recommendationTopic) return result.cards;
              try {
                const personalized = await browse({
                  data: { source: repo.id, query: recommendationTopic, page: 1 },
                });
                return [
                  ...new Map(
                    [...personalized.cards, ...result.cards].map((card) => [card.id, card]),
                  ).values(),
                ];
              } catch {
                return result.cards;
              }
            }
            return [];
          }),
        ).then((results) => {
          if (current !== request.current) return;
          const nextCards: RemoteCard[] = [];
          const nextErrors: string[] = [];
          results.forEach((result, index) => {
            const repo = selected[index];
            if (result.status === "fulfilled") nextCards.push(...result.value);
            else
              nextErrors.push(
                `${repo?.name ?? "Repository"}: ${result.reason instanceof Error ? result.reason.message : "Unavailable"}`,
              );
          });
          setCards(nextCards);
          setErrors(nextErrors);
          setLoading(false);
        });
      },
      query ? 350 : 0,
    );
    return () => window.clearTimeout(timer);
  }, [browse, query, reload, refresh, recommendationTopic, repositories, source]);

  async function openCard(card: RemoteCard, chat = true, favorite = false) {
    const key = `${card.repositoryId}:${card.id}`;
    const existing = getState().characters.find(
      (item) => item.repository === card.repositoryId && item.remoteId === card.id,
    );
    if (existing) {
      if (favorite)
        setState((state) => ({
          ...state,
          characters: state.characters.map((item) =>
            item.id === existing.id ? { ...item, liked: true } : item,
          ),
        }));
      if (chat) await navigate({ to: "/chat/$id", params: { id: existing.id } });
      return;
    }
    setOpening(key);
    try {
      const data =
        card.source === "chub"
          ? await downloadChub(card)
          : card.source === "custom"
            ? await downloadCustomCard(card)
            : await download({
                data: {
                  source: card.source as "risu" | "character-tavern" | "wyvern",
                  id: card.id,
                  ...(card.avatar ? { avatar: card.avatar } : {}),
                },
              });
      const sourceAvatar = data.avatar || card.avatar;
      let avatar = sourceAvatar;
      if (sourceAvatar.startsWith("data:")) {
        try {
          avatar = await resizeImage(await (await fetch(sourceAvatar)).blob(), 512);
        } catch {
          avatar = card.avatar;
        }
      }
      const character: Character = {
        id: uid(),
        name: data.name || card.name,
        tagline: data.tagline || card.tagline,
        description: data.description ?? "",
        greeting: data.greeting ?? "",
        definition: data.definition ?? "",
        avatar,
        tags: data.tags?.length ? data.tags : card.tags,
        creator: data.creator ?? "",
        createdAt: Date.now(),
        imported: true,
        repository: card.repositoryId,
        remoteId: card.id,
        liked: favorite,
      };
      setState((state) => ({ ...state, characters: [character, ...state.characters] }));
      toast.success(`${character.name} downloaded`);
      if (chat) await navigate({ to: "/chat/$id", params: { id: character.id } });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "This card could not be downloaded.");
    } finally {
      setOpening("");
    }
  }

  function addRepository(event: React.FormEvent) {
    event.preventDefault();
    if (!validRepositoryUrl(url)) {
      toast.error("Enter a valid JSON repository URL.");
      return;
    }
    const repository = { id: uid(), name: name.trim() || repositoryName(url), url: url.trim() };
    setState((state) => ({ ...state, repositories: [...state.repositories, repository] }));
    setSource(repository.id);
    setName("");
    setUrl("");
    setAdding(false);
  }

  return (
    <section aria-label="Card repositories">
      <div className="no-scrollbar mb-5 flex gap-2 overflow-x-auto pb-1">
        <Button
          role="tab"
          aria-selected={source === "all"}
          variant={source === "all" ? "default" : "outline"}
          size="sm"
          className="filter-pill shrink-0"
          onClick={() => setSource("all")}
        >
          All sources
        </Button>
        {BUILT_IN_REPOSITORIES.map((repo) => (
          <Button
            key={repo.id}
            role="tab"
            aria-selected={source === repo.id}
            variant={source === repo.id ? "default" : "outline"}
            size="sm"
            className="filter-pill shrink-0"
            onClick={() => setSource(repo.id)}
          >
            {repo.name}
          </Button>
        ))}
        {repositories.map((repo) => (
          <Button
            key={repo.id}
            role="tab"
            aria-selected={source === repo.id}
            variant={source === repo.id ? "default" : "outline"}
            size="sm"
            className="filter-pill shrink-0"
            onClick={() => setSource(repo.id)}
          >
            {repo.name}
          </Button>
        ))}
        <Button
          variant="outline"
          size="sm"
          className="filter-pill shrink-0"
          aria-label="Add repository"
          onClick={() => setAdding(true)}
        >
          <Plus />
        </Button>
      </div>

      <AnimatedPanel panelKey={source}>
        <div
          className="discovery-grid grid grid-cols-2 gap-x-4 gap-y-5 lg:grid-cols-3 xl:grid-cols-4"
          aria-busy={loading}
        >
          {[...cards]
            .sort((a, b) => recommendationScore(b, weights) - recommendationScore(a, weights))
            .map((card, index) => {
              const key = `${card.repositoryId}:${card.id}`;
              return (
                <article
                  key={key}
                  className="min-w-0 animate-fade-up"
                  style={{ animationDelay: `${Math.min(index, 8) * 35}ms` }}
                >
                  <RemoteCardActions
                    name={card.name}
                    onChat={() => openCard(card)}
                    onDownload={() => openCard(card, false)}
                    onFavorite={() => openCard(card, false, true)}
                  >
                    <Button
                      type="button"
                      variant="ghost"
                      className="press block h-auto w-full min-w-0 rounded-none p-0 text-left hover:bg-transparent"
                      aria-label={`Download ${card.name}`}
                      disabled={Boolean(opening)}
                      onClick={() => void openCard(card)}
                    >
                      <div className="relative">
                        <Avatar
                          src={card.avatar}
                          name={card.name}
                          className="aspect-square h-auto w-full rounded-2xl text-4xl"
                        />
                        <span className="absolute top-2 right-2 flex size-9 items-center justify-center rounded-full bg-background/70 backdrop-blur-md">
                          {opening === key ? (
                            <RefreshCw className="size-4 animate-spin" />
                          ) : (
                            <Download className="size-4" />
                          )}
                        </span>
                      </div>
                      <h2 className="mt-1.5 truncate text-[0.9375rem] font-semibold">
                        {card.name}
                      </h2>
                      <p className="line-clamp-2 text-sm leading-5 text-muted-foreground">
                        {card.tagline ||
                          BUILT_IN_REPOSITORIES.find((repo) => repo.id === card.repositoryId)
                            ?.name ||
                          repositories.find((repo) => repo.id === card.repositoryId)?.name}
                      </p>
                    </Button>
                  </RemoteCardActions>
                </article>
              );
            })}
          {loading &&
            Array.from({ length: 6 }, (_, index) => (
              <div
                key={index}
                className="aspect-square animate-pulse rounded-2xl bg-secondary"
                aria-hidden="true"
              />
            ))}
        </div>
      </AnimatedPanel>
      {!loading && !cards.length && !errors.length && (
        <p className="py-8 text-center text-sm text-muted-foreground">No cards found.</p>
      )}
      {errors.map((error) => (
        <p key={error} className="mt-4 text-sm text-muted-foreground">
          {error}
        </p>
      ))}
      {!!errors.length && (
        <Button
          variant="outline"
          size="sm"
          className="mt-3"
          onClick={() => setReload((value) => value + 1)}
        >
          <RefreshCw /> Retry
        </Button>
      )}

      <Dialog open={adding} onOpenChange={setAdding}>
        <DialogContent className="max-w-md">
          <DialogTitle>Add repository</DialogTitle>
          <DialogDescription className="sr-only">Add a JSON card list</DialogDescription>
          {!!repositories.length && (
            <div className="divide-y divide-border">
              {repositories.map((repo) => (
                <div key={repo.id} className="flex items-center gap-3 py-2">
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{repo.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{repo.url}</p>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label={`Remove ${repo.name}`}
                    onClick={async () => {
                      if (!(await confirmAction(`Remove ${repo.name}?`))) return;
                      setState((state) => ({
                        ...state,
                        repositories: state.repositories.filter((item) => item.id !== repo.id),
                      }));
                      if (source === repo.id) setSource("all");
                    }}
                  >
                    <Trash2 className="text-destructive" />
                  </Button>
                </div>
              ))}
            </div>
          )}
          <form className="space-y-4" onSubmit={addRepository}>
            <label className="block text-sm text-muted-foreground">
              Name
              <input
                className="field mt-2"
                value={name}
                onChange={(event) => setName(event.target.value)}
                maxLength={40}
                placeholder="Optional"
              />
            </label>
            <label className="block text-sm text-muted-foreground">
              JSON URL
              <input
                className="field mt-2"
                type="url"
                required
                value={url}
                onChange={(event) => setUrl(event.target.value)}
                maxLength={2048}
                placeholder="https://example.com/cards.json"
              />
            </label>
            <Button type="submit" className="w-full rounded-full">
              Add repository
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </section>
  );
}
