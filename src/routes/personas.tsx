import { createFileRoute } from "@tanstack/react-router";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { Avatar } from "@/components/app/Avatar";
import { confirmAction } from "@/components/app/ConfirmAction";
import { PersonaEditor } from "@/components/app/PersonaEditor";
import { PersonaPicker } from "@/components/app/PersonaPicker";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { setState, uid, useStore, type Persona } from "@/lib/store";

export const Route = createFileRoute("/personas")({
  head: () => ({
    meta: [
      { title: "Personas — msg.ai" },
      { name: "description", content: "Create and choose your chat personas." },
      { property: "og:title", content: "Personas — msg.ai" },
      { property: "og:description", content: "Create and choose your chat personas." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Personas,
});

function Personas() {
  return (
    <div className="reference-page mx-auto max-w-xl px-4 pt-6 md:pt-8">
      <h1 className="mb-5 text-2xl font-semibold">Personas</h1>
      <PersonasContent />
    </div>
  );
}

export function PersonasContent() {
  const personas = useStore((state) => state.personas);
  const [draft, setDraft] = useState<Persona | null>(null);

  return (
    <div className="min-w-0">
      <div className="reference-header mb-5 flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold">Personas</h2>
        <Button
          variant="secondary"
          size="icon"
          aria-label="New persona"
          onClick={() => setDraft({ id: uid(), name: "", avatar: "", bio: "" })}
        >
          <Plus />
        </Button>
      </div>
      <PersonaPicker />
      <div className="mt-4 divide-y divide-border">
        {personas.map((persona) => (
          <div key={persona.id} className="flex items-center gap-3 py-3">
            <Avatar src={persona.avatar} name={persona.name} className="size-10" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{persona.name}</p>
              {persona.bio && (
                <p className="truncate text-xs text-muted-foreground">{persona.bio}</p>
              )}
            </div>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Edit ${persona.name}`}
              onClick={() => setDraft(persona)}
            >
              <Pencil />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              aria-label={`Delete ${persona.name}`}
              onClick={async () => {
                if (!(await confirmAction(`Delete ${persona.name}?`))) return;
                setState((state) => ({
                  ...state,
                  personas: state.personas.filter((item) => item.id !== persona.id),
                  defaultPersonaId:
                    state.defaultPersonaId === persona.id ? "" : state.defaultPersonaId,
                  chats: Object.fromEntries(
                    Object.entries(state.chats).map(([id, chat]) => [
                      id,
                      chat.personaId === persona.id ? { ...chat, personaId: "" } : chat,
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
        <DialogContent className="max-w-md">
          <DialogTitle>Persona</DialogTitle>
          <DialogDescription className="sr-only">Persona editor</DialogDescription>
          {draft && <PersonaEditor key={draft.id} initial={draft} onSaved={() => setDraft(null)} />}
        </DialogContent>
      </Dialog>
    </div>
  );
}
