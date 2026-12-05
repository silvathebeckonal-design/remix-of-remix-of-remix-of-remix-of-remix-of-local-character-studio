import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { ImagePlus, Upload, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getState, resizeImage, setState, uid, useStore, type Character } from "@/lib/store";
import { mapCard, readPngCard } from "@/lib/card";
import { takePendingImport } from "@/lib/pending-import";
import { Field } from "@/components/app/ProfileForm";
import { Avatar } from "@/components/app/Avatar";
import { Button } from '@/components/ui/button';

type Search = { edit?: string; import?: boolean };

export const Route = createFileRoute("/create")({
  validateSearch: (s: Record<string, unknown>): Search => ({
    ...(typeof s["edit"] === "string" ? { edit: s["edit"] } : {}),
    ...(s["import"] === true || s["import"] === "true" ? { import: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Create a character — msg.ai" },
      { name: "description", content: "Make a character or import a character card." },
      { property: "og:title", content: "Create a character — msg.ai" },
      { property: "og:description", content: "Make a character or import a character card." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Create,
});

const blank = { name: "", tagline: "", description: "", greeting: "", definition: "", avatar: "", tags: [] as string[] };

function Create() {
  const { edit, import: openImport } = Route.useSearch();
  const navigate = useNavigate();
  const existing = useStore((s) => s.characters.find((c) => c.id === edit));
  const [f, setF] = useState(() => (existing ? { ...existing } : { ...blank }));
  const [creator, setCreator] = useState<string | null>(existing?.creator ?? null);
  const [imported, setImported] = useState(existing?.imported ?? false);
  const [tag, setTag] = useState("");
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const file = takePendingImport();
    if (file) void importFile(file);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function importFile(file: File) {
    try {
      if (file.name.endsWith(".json")) {
        const card = mapCard(JSON.parse(await file.text()));
        setF((p) => ({ ...p, ...card, tags: card.tags ?? [] }));
        if (card.creator) setCreator(card.creator);
      } else {
        const card = readPngCard(await file.arrayBuffer());
        const avatar = await resizeImage(file, 512);
        if (card) {
          setF((p) => ({ ...p, ...card, tags: card.tags ?? [], avatar }));
          if (card.creator) setCreator(card.creator);
        } else {
          setF((p) => ({ ...p, avatar }));
          toast("No embedded card found — used the image as the avatar.");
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
    if (!f.name.trim()) {
      toast.error("Give your character a name");
      return;
    }
    const me = getState().profile?.name ?? "anonymous";
    const c: Character = {
      ...f,
      id: existing?.id ?? uid(),
      createdAt: existing?.createdAt ?? Date.now(),
      creator: creator ?? me,
      imported,
    };
    setState((s) => ({ ...s, characters: existing ? s.characters.map((x) => (x.id === c.id ? c : x)) : [c, ...s.characters] }));
    navigate({ to: "/chat/$id", params: { id: c.id } });
  }

  const set = (k: keyof typeof blank) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });

  return (
    <div className="mx-auto max-w-2xl px-4 pt-6 md:pt-10">
      <div className="mb-6 grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
        <h1 className="text-xl font-semibold animate-fade-up">{existing ? "Edit character" : "Create a character"}</h1>
        <Button variant="outline"
          onClick={() => fileRef.current?.click()}
          className={`press flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold ${openImport ? "border-accent bg-accent text-accent-foreground" : "border-border"}`}
        >
          <Upload className="size-4" /> Import card
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="image/png,image/*,.json"
          className="sr-only"
          aria-label="Import character card"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void importFile(file);
            e.target.value = "";
          }}
        />
      </div>

      <div className="space-y-5 animate-fade-up [animation-delay:80ms]">
        <label className="group relative mx-auto block w-fit cursor-pointer">
          <Avatar src={f.avatar} name={f.name || "?"} className="size-20 rounded-xl text-3xl transition group-hover:opacity-80" />
          <span className="absolute -right-2 -bottom-2 flex size-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition group-hover:scale-110">
            <ImagePlus className="size-5" />
          </span>
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label="Character image"
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (file) setF({ ...f, avatar: await resizeImage(file, 512) });
            }}
          />
        </label>
        <Field label="Name">
          <input value={f.name} onChange={set("name")} maxLength={40} placeholder="Character name" className="field" />
        </Field>
        <Field label="Tagline">
          <input value={f.tagline} onChange={set("tagline")} maxLength={80} placeholder="A short line shown under the name" className="field" />
        </Field>
        <Field label="Description & personality">
          <textarea value={f.description} onChange={set("description")} rows={5} placeholder="Who is {{char}}? How do they talk, what do they want?" className="field resize-y" />
        </Field>
        <Field label="Greeting">
          <textarea value={f.greeting} onChange={set("greeting")} rows={3} placeholder="Opening message" className="field resize-y" />
        </Field>
        <Field label="Definition / example dialogue (optional)">
          <textarea value={f.definition} onChange={set("definition")} rows={4} className="field resize-y" />
        </Field>
        <Field label="Tags">
          <div className="flex flex-wrap gap-2">
            {f.tags.map((t) => (
              <span key={t} className="flex items-center gap-1 rounded-full bg-secondary py-1 pr-1.5 pl-3 text-sm animate-pop-in">
                {t}
                <button aria-label={`Remove ${t}`} onClick={() => setF({ ...f, tags: f.tags.filter((x) => x !== t) })} className="press rounded-full p-0.5 hover:bg-muted">
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
            <input
              value={tag}
              onChange={(e) => setTag(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && tag.trim()) {
                  e.preventDefault();
                  if (!f.tags.includes(tag.trim())) setF({ ...f, tags: [...f.tags, tag.trim()].slice(0, 6) });
                  setTag("");
                }
              }}
              placeholder="Add tag + Enter"
              className="field w-40 rounded-full py-1.5"
            />
          </div>
        </Field>
        <Button onClick={save} className="w-full">
          {existing ? "Save changes" : "Create character"}
        </Button>
      </div>
    </div>
  );
}
