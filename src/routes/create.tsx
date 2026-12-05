import { createFileRoute } from "@tanstack/react-router";
import { CharacterEditor } from "@/components/app/CharacterEditor";
import { useStore } from "@/lib/store";

type Search = { edit?: string; import?: boolean };

export const Route = createFileRoute("/create")({
  validateSearch: (search: Record<string, unknown>): Search => ({
    ...(typeof search["edit"] === "string" ? { edit: search["edit"] } : {}),
    ...(search["import"] === true || search["import"] === "true" ? { import: true } : {}),
  }),
  head: () => ({
    meta: [
      { title: "Character editor — msg.ai" },
      { name: "description", content: "Create, edit or import a character." },
      { property: "og:title", content: "Character editor — msg.ai" },
      { property: "og:description", content: "Create, edit or import a character." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: Create,
});

function Create() {
  const { edit, import: openImport } = Route.useSearch();
  const existing = useStore((state) => state.characters.find((character) => character.id === edit));

  return (
    <div className="reference-page mx-auto max-w-2xl px-4 pt-6 md:pt-8">
      <h1 className="mb-5 text-2xl font-semibold">{existing ? "Character" : "Create"}</h1>
      <CharacterEditor
        key={existing?.id ?? "new"}
        {...(existing ? { existing } : {})}
        openImport={openImport ?? false}
      />
    </div>
  );
}
