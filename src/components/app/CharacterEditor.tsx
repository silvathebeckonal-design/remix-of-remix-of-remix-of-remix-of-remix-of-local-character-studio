import { useNavigate } from "@tanstack/react-router";
import { ImagePlus, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Avatar } from "@/components/app/Avatar";
import { Field } from "@/components/app/ProfileForm";
import { Button } from "@/components/ui/button";
import { mapCard, readPngCard } from "@/lib/card";
import { takePendingImport } from "@/lib/pending-import";
import { getState, resizeImage, setState, uid, type Character } from "@/lib/store";

type CharacterDraft = Pick<
  Character,
  "name" | "tagline" | "description" | "greeting" | "definition" | "avatar" | "tags"
>;
type TextField = Exclude<keyof CharacterDraft, "tags">;

const blank: CharacterDraft = {
  name: "",
  tagline: "",
  description: "",
  greeting: "",
  definition: "",
  avatar: "",
  tags: [],
};

export function CharacterEditor({
  existing,
  openImport = false,
  onSaved,
}: {
  existing?: Character;
  openImport?: boolean;
  onSaved?: () => void;
}) {
  const navigate = useNavigate();
  const [draft, setDraft] = useState<CharacterDraft>(() =>
    existing
      ? {
          name: existing.name,
          tagline: existing.tagline,
          description: existing.description,
          greeting: existing.greeting,
          definition: existing.definition,
          avatar: existing.avatar,
          tags: [...existing.tags],
        }
      : { ...blank, tags: [] },
  );
  const [creator, setCreator] = useState<string | null>(existing?.creator ?? null);
  const [imported, setImported] = useState(existing?.imported ?? false);
  const [tag, setTag] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const file = takePendingImport();
    if (file) void importFile(file);
    // The pending file is consumed once when the editor opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function importFile(file: File) {
    try {
      if (file.name.endsWith(".json")) {
        const card = mapCard(JSON.parse(await file.text()));
        setDraft((current) => ({ ...current, ...card, tags: card.tags ?? [] }));
        if (card.creator) setCreator(card.creator);
      } else {
        const card = readPngCard(await file.arrayBuffer());
        const avatar = await resizeImage(file, 512);
        if (card) {
          setDraft((current) => ({ ...current, ...card, tags: card.tags ?? [], avatar }));
          if (card.creator) setCreator(card.creator);
        } else {
          setDraft((current) => ({ ...current, avatar }));
          toast("Image added");
          return;
        }
      }
      toast.success("Character card imported");
      setImported(true);
    } catch {
      toast.error("Couldn't read that file");
    }
  }

  function save() {
    if (!draft.name.trim()) {
      toast.error("Enter a name");
      return;
    }
    const character: Character = {
      ...existing,
      ...draft,
      name: draft.name.trim(),
      id: existing?.id ?? uid(),
      createdAt: existing?.createdAt ?? Date.now(),
      creator: creator ?? getState().profile?.name ?? "anonymous",
      imported,
    };
    setState((state) => ({
      ...state,
      characters: existing
        ? state.characters.map((item) => (item.id === character.id ? character : item))
        : [character, ...state.characters],
    }));
    onSaved?.();
    void navigate({ to: "/chat/$id", params: { id: character.id } });
  }

  const setText =
    (key: TextField) => (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setDraft({ ...draft, [key]: event.target.value });

  return (
    <div className="space-y-4">
      <Button
        variant="outline"
        onClick={() => fileRef.current?.click()}
        className={`w-full ${openImport ? "border-accent" : ""}`}
      >
        <Upload /> Import card
      </Button>
      <input
        ref={fileRef}
        type="file"
        accept="image/png,image/*,.json"
        className="sr-only"
        aria-label="Import character card"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void importFile(file);
          event.target.value = "";
        }}
      />

      <label className="group relative mx-auto block w-fit cursor-pointer">
        <Avatar
          src={draft.avatar}
          name={draft.name || "?"}
          className="size-20 rounded-2xl text-3xl transition group-hover:opacity-80"
        />
        <span className="absolute -right-2 -bottom-2 flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <ImagePlus className="size-5" />
        </span>
        <input
          type="file"
          accept="image/*"
          className="sr-only"
          aria-label="Character image"
          onChange={async (event) => {
            const file = event.target.files?.[0];
            if (file) setDraft({ ...draft, avatar: await resizeImage(file, 512) });
          }}
        />
      </label>
      <Field label="Name">
        <input
          value={draft.name}
          onChange={setText("name")}
          maxLength={40}
          placeholder="Name"
          className="field"
        />
      </Field>
      <Field label="Tagline">
        <input
          value={draft.tagline}
          onChange={setText("tagline")}
          maxLength={80}
          placeholder="Tagline"
          className="field"
        />
      </Field>
      <Field label="Personality">
        <textarea
          value={draft.description}
          onChange={setText("description")}
          rows={5}
          placeholder="Personality"
          className="field resize-y"
        />
      </Field>
      <Field label="Greeting">
        <textarea
          value={draft.greeting}
          onChange={setText("greeting")}
          rows={3}
          placeholder="Greeting"
          className="field resize-y"
        />
      </Field>
      <Field label="Example dialogue">
        <textarea
          value={draft.definition}
          onChange={setText("definition")}
          rows={4}
          placeholder="Optional"
          className="field resize-y"
        />
      </Field>
      <Field label="Tags">
        <div className="flex flex-wrap gap-2">
          {draft.tags.map((item) => (
            <span
              key={item}
              className="flex items-center gap-1 rounded-full bg-secondary py-1 pr-1.5 pl-3 text-sm"
            >
              {item}
              <button
                type="button"
                aria-label={`Remove ${item}`}
                onClick={() =>
                  setDraft({ ...draft, tags: draft.tags.filter((tagItem) => tagItem !== item) })
                }
                className="press rounded-full p-0.5 hover:bg-muted"
              >
                <X className="size-3.5" />
              </button>
            </span>
          ))}
          <input
            value={tag}
            onChange={(event) => setTag(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && tag.trim()) {
                event.preventDefault();
                if (!draft.tags.includes(tag.trim()))
                  setDraft({ ...draft, tags: [...draft.tags, tag.trim()].slice(0, 6) });
                setTag("");
              }
            }}
            placeholder="Add tag"
            className="field w-32 rounded-full py-1.5"
          />
        </div>
      </Field>
      <Button onClick={save} className="h-12 w-full">
        {existing ? "Save" : "Create"}
      </Button>
    </div>
  );
}
