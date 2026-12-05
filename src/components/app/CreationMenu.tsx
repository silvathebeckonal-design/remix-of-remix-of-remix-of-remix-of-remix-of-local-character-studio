import { Bot, ChevronRight, UserRound } from "lucide-react";
import { useState } from "react";
import { CharacterEditor } from "@/components/app/CharacterEditor";
import { PersonaEditor } from "@/components/app/PersonaEditor";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { uid } from "@/lib/store";
import { AnimatedPanel } from "./AnimatedPanel";

type CreationView = "options" | "persona" | "character";

export function CreationMenu({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [view, setView] = useState<CreationView>("options");
  const [personaId, setPersonaId] = useState(uid);

  function changeOpen(next: boolean) {
    onOpenChange(next);
    if (!next) setView("options");
  }

  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogContent className="max-w-md">
        <DialogTitle>
          {view === "options" ? "Create" : view === "persona" ? "Persona" : "Character"}
        </DialogTitle>
        <DialogDescription className="sr-only">
          {view === "options" ? "Choose what to create" : "Editor"}
        </DialogDescription>
        <AnimatedPanel panelKey={view}>
          {view === "options" && (
            <div className="grid gap-2">
              <Button
                variant="secondary"
                className="h-16 justify-start rounded-2xl px-4 text-base"
                onClick={() => {
                  setPersonaId(uid());
                  setView("persona");
                }}
              >
                <UserRound className="size-6" />
                Persona
                <ChevronRight className="ml-auto text-muted-foreground" />
              </Button>
              <Button
                variant="secondary"
                className="h-16 justify-start rounded-2xl px-4 text-base"
                onClick={() => setView("character")}
              >
                <Bot className="size-6" />
                Character
                <ChevronRight className="ml-auto text-muted-foreground" />
              </Button>
            </div>
          )}
          {view === "persona" && (
            <PersonaEditor
              key={personaId}
              initial={{ id: personaId, name: "", avatar: "", bio: "" }}
              onSaved={() => changeOpen(false)}
            />
          )}
          {view === "character" && <CharacterEditor key={view} onSaved={() => changeOpen(false)} />}
        </AnimatedPanel>
      </DialogContent>
    </Dialog>
  );
}
