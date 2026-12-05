import { confirmAction } from "@/components/app/ConfirmAction";
import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Camera, Pencil, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { PersonaPicker } from "@/components/app/PersonaPicker";
import { Avatar } from "@/components/app/Avatar";
import { resizeImage, setState, uid, useStore, type Persona } from "@/lib/store";
import { isValidName } from "@/lib/profile";
export const Route = createFileRoute("/personas")({
  head: () => ({
    meta: [
      { title: "Personas — msg.ai" },
      { name: "description", content: "Create and choose your local chat personas." },
      { property: "og:title", content: "Personas — msg.ai" },
      { property: "og:description", content: "Create and choose your local chat personas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Personas,
});
function Personas() {
  const personas = useStore((s) => s.personas);
  const [draft, setDraft] = useState<Persona | null>(null);
  return (
    <div className="mx-auto max-w-xl px-4 py-6">
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-xl font-semibold">Personas</h1>
        <Button
          variant="secondary"
          onClick={() => setDraft({ id: uid(), name: "", avatar: "", bio: "" })}
        >
          <Plus />
          New persona
        </Button>
      </div>
      <PersonaPicker />
      <div className="mt-6 divide-y divide-border">
        {personas.map((p) => (
          <div key={p.id} className="flex items-center gap-3 py-3">
            <Avatar src={p.avatar} name={p.name} className="size-10" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{p.name}</p>
              <p className="truncate text-xs text-muted-foreground">{p.bio}</p>
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${p.name}`}
              title="Edit persona"
              onClick={() => setDraft(p)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${p.name}`}
              title="Delete persona"
              onClick={async () => {
                if (!(await confirmAction(`Delete ${p.name}?`))) return;
                setState((s) => ({
                  ...s,
                  personas: s.personas.filter((x) => x.id !== p.id),
                  defaultPersonaId: s.defaultPersonaId === p.id ? "" : s.defaultPersonaId,
                  chats: Object.fromEntries(
                    Object.entries(s.chats).map(([id, c]) => [
                      id,
                      c.personaId === p.id ? { ...c, personaId: "" } : c,
                    ]),
                  ),
                }));
              }}
            >
              <Trash2 className="text-destructive" />
            </Button>
          </div>
        ))}
      </div>
      <Dialog
        open={draft !== null}
        onOpenChange={(open) => {
          if (!open) setDraft(null);
        }}
      >
        <DialogContent>
          <DialogTitle>
            {draft && personas.some((p) => p.id === draft.id) ? "Edit persona" : "New persona"}
          </DialogTitle>
          <DialogDescription>Your name and bio for character conversations.</DialogDescription>
          {draft && (
            <form
              className="space-y-4"
              onSubmit={(e) => {
                e.preventDefault();
                if (!isValidName(draft.name)) return;
                const next = { ...draft, name: draft.name.trim() };
                setState((s) => ({
                  ...s,
                  personas: [...s.personas.filter((p) => p.id !== next.id), next],
                }));
                setDraft(null);
                toast.success("Persona saved");
              }}
            >
              <label className="relative mx-auto block w-fit cursor-pointer">
                <Avatar src={draft.avatar} name={draft.name} className="size-16" />
                <Camera className="absolute right-0 bottom-0 size-5 text-accent" />
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  aria-label="Persona picture"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) setDraft({ ...draft, avatar: await resizeImage(file) });
                  }}
                />
              </label>
              <label className="block text-xs text-muted-foreground">
                Name
                <input
                  aria-label="Persona name"
                  maxLength={40}
                  className="field mt-2"
                  value={draft.name}
                  onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                />
              </label>
              <label className="block text-xs text-muted-foreground">
                Bio
                <textarea
                  aria-label="Persona bio"
                  rows={4}
                  className="field mt-2"
                  value={draft.bio}
                  onChange={(e) => setDraft({ ...draft, bio: e.target.value })}
                />
              </label>
              <Button type="submit" disabled={!isValidName(draft.name)} className="w-full">
                Save persona
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
