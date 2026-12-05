import { confirmAction } from "@/components/app/ConfirmAction";
import { createFileRoute, Link } from "@tanstack/react-router";
import { Download, MoreHorizontal, Pencil, Settings, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { setState, useStore, type Character } from "@/lib/store";
import { Avatar } from "@/components/app/Avatar";
import { CharacterRow } from "@/components/app/CharacterRow";
import { ProfileForm } from "@/components/app/ProfileForm";
import { PageTools } from "@/components/app/PageTools";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Search } from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/profile")({
  head: () => ({
    meta: [
      { title: "Profile — msg.ai" },
      { name: "description", content: "Your profile and liked characters." },
      { property: "og:title", content: "Profile — msg.ai" },
      { property: "og:description", content: "Your profile and liked characters." },
      { property: "og:type", content: "profile" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: ProfilePage,
});

function exportCard(c: Character) {
  const json = {
    spec: "chara_card_v2",
    spec_version: "2.0",
    data: {
      name: c.name,
      description: c.description,
      first_mes: c.greeting,
      mes_example: c.definition,
      creator_notes: c.tagline,
      tags: c.tags,
      creator: c.creator,
    },
  };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(json, null, 2)], { type: "application/json" }),
  );
  a.download = `${c.name || "character"}.json`;
  a.click();
}

export function ProfilePage() {
  const profile = useStore((s) => s.profile);
  const characters = useStore((s) => s.characters);
  const chats = useStore((s) => s.chats);
  const [editing, setEditing] = useState(false);
  const [menu, setMenu] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const liked = characters
    .filter((c) => c.liked)
    .filter((c) => (c.name + c.tagline).toLowerCase().includes(q.toLowerCase()));
  const selected = characters.find((c) => c.id === menu);

  return (
    <div className="reference-page mx-auto max-w-2xl px-4 pt-6 md:pt-8">
      <div className="reference-header mb-5 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="truncate text-2xl font-semibold">Profile</h1>
        <PageTools />
      </div>

      <section className="animate-fade-up rounded-[24px] border border-border bg-card/50 p-5">
        <div className="flex items-center gap-4">
          <Avatar
            src={profile?.avatar ?? ""}
            name={profile?.name ?? "?"}
            className="size-20 rounded-[24px] text-3xl"
          />
          <div className="min-w-0 flex-1">
            <h2 className="break-words text-2xl font-semibold">{profile?.name}</h2>
            {profile?.bio && (
              <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">{profile.bio}</p>
            )}
          </div>
        </div>
        <div className="mt-5 flex gap-2">
          <Button
            variant="secondary"
            className="h-11 flex-1 rounded-full"
            onClick={() => setEditing(true)}
          >
            Edit profile
          </Button>
          <Button asChild variant="secondary" size="icon" className="size-11 rounded-full">
            <Link to="/settings" aria-label="Settings">
              <Settings />
            </Link>
          </Button>
        </div>
      </section>

      <div className="mt-7 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Liked characters</h2>
        <span className="text-sm text-muted-foreground">{liked.length}</span>
      </div>
      {characters.some((c) => c.liked) && (
        <div className="relative mt-3">
          <Search className="absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
          <input
            aria-label="Search liked characters"
            placeholder="Search"
            value={q}
            onChange={(event) => setQ(event.target.value)}
            className="field glass-surface h-10 rounded-full pl-11"
          />
        </div>
      )}
      <div className="mt-3 space-y-1">
        {liked.map((c, i) => (
          <CharacterRow
            key={c.id}
            c={c}
            index={i}
            chats={chats[c.id]?.messages.length ?? 0}
            action={
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${c.name}`}
                onClick={() => setMenu(c.id)}
              >
                <MoreHorizontal />
              </Button>
            }
          />
        ))}
        {!liked.length && (
          <p className="py-6 text-sm text-muted-foreground">No liked characters.</p>
        )}
      </div>

      <Dialog open={editing} onOpenChange={setEditing}>
        <DialogContent>
          <DialogTitle>Edit profile</DialogTitle>
          <DialogDescription className="sr-only">Edit your name, picture and bio</DialogDescription>
          <ProfileForm initial={profile} onDone={() => setEditing(false)} submitLabel="Save" />
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(selected)}
        onOpenChange={(open) => {
          if (!open) setMenu(null);
        }}
      >
        <DialogContent className="max-w-md gap-2">
          <DialogTitle>{selected?.name}</DialogTitle>
          <DialogDescription className="sr-only">Character actions</DialogDescription>
          {selected && (
            <>
              <Button
                asChild
                variant="secondary"
                className="h-12 justify-start rounded-2xl"
                onClick={() => setMenu(null)}
              >
                <Link to="/create" search={{ edit: selected.id }}>
                  <Pencil /> Edit
                </Link>
              </Button>
              <Button
                variant="secondary"
                className="h-12 justify-start rounded-2xl"
                onClick={() => {
                  exportCard(selected);
                  setMenu(null);
                }}
              >
                <Download /> Export
              </Button>
              <Button
                variant="secondary"
                className="h-12 justify-start rounded-2xl text-destructive"
                onClick={async () => {
                  if (!(await confirmAction(`Delete ${selected.name}?`))) return;
                  setState((state) => {
                    const { [selected.id]: _gone, ...rest } = state.chats;
                    return {
                      ...state,
                      characters: state.characters.filter((x) => x.id !== selected.id),
                      chats: rest,
                    };
                  });
                  setMenu(null);
                  toast.success("Character deleted");
                }}
              >
                <Trash2 /> Delete
              </Button>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
