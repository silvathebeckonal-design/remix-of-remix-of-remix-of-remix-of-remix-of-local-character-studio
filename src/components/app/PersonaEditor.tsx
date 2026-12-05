import { Camera } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/app/Avatar";
import { Button } from "@/components/ui/button";
import { isValidName } from "@/lib/profile";
import { resizeImage, setState, type Persona } from "@/lib/store";

export function PersonaEditor({
  initial,
  onSaved,
}: {
  initial: Persona;
  onSaved: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const valid = isValidName(draft.name);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        if (!valid) return;
        const next = { ...draft, name: draft.name.trim() };
        setState((state) => ({
          ...state,
          personas: [...state.personas.filter((persona) => persona.id !== next.id), next],
        }));
        onSaved();
        toast.success("Persona saved");
      }}
    >
      <label className="group relative mx-auto block w-fit cursor-pointer">
        <Avatar src={draft.avatar} name={draft.name} className="size-20 text-2xl" />
        <span className="absolute -right-2 -bottom-2 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Camera className="size-4" />
        </span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Persona picture"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (file) setDraft({ ...draft, avatar: await resizeImage(file) });
          }}
        />
      </label>
      <label className="block text-sm font-medium text-muted-foreground">
        Name
        <input
          aria-label="Persona name"
          maxLength={40}
          className="field mt-2"
          value={draft.name}
          onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          placeholder="Name"
        />
      </label>
      <label className="block text-sm font-medium text-muted-foreground">
        Bio
        <textarea
          aria-label="Persona bio"
          rows={4}
          className="field mt-2 resize-none"
          value={draft.bio}
          onChange={(event) => setDraft({ ...draft, bio: event.target.value })}
          placeholder="Bio"
        />
      </label>
      <Button type="submit" disabled={!valid} className="h-12 w-full">
        Save
      </Button>
    </form>
  );
}
