import { describe, expect, it } from "vitest";
import { parseCharacterTavernCards, parseRisuCards } from "@/lib/repository-parser";
import { normalizeCustomCards } from "@/lib/repositories";

const risu = `<a href="/character/1984d184-6103-4752-ad47-38755ac0d55d"><img src="https://sv.risuai.xyz/resource/abc" alt="Suguru Geto"><h2>Suguru Geto</h2><span>By someone</span><p>A &amp; B</p><a href="/?q=tag%3Aanime">anime</a></a>`;
const tavern = `<a href="../character/subaru67/felicia_grace_miller"><img src="https://ct-cards.storage.character-tavern.com/subaru67/felicia_grace_miller.png?width=400&amp;quality=80" alt="Felicia"><h3>Felicia Grace Miller</h3><p title="Your hurricane childhood friend">short</p></a>`;

describe("card repository parsers", () => {
  it("reads Risu Realm cards without creator credits", () => {
    expect(parseRisuCards(risu)).toEqual([
      expect.objectContaining({
        id: "1984d184-6103-4752-ad47-38755ac0d55d",
        name: "Suguru Geto",
        tagline: "A & B",
        tags: ["anime"],
      }),
    ]);
  });

  it("reads Character Tavern paths, names, taglines and image URLs", () => {
    expect(parseCharacterTavernCards(tavern)).toEqual([
      expect.objectContaining({
        id: "subaru67/felicia_grace_miller",
        name: "Felicia Grace Miller",
        tagline: "Your hurricane childhood friend",
        avatar:
          "https://ct-cards.storage.character-tavern.com/subaru67/felicia_grace_miller.png?width=400&quality=80",
      }),
    ]);
  });

  it("normalizes reusable JSON repositories and keeps full cards available for download", () => {
    const cards = normalizeCustomCards(
      {
        cards: [
          {
            id: "one",
            name: "Ada",
            description: "A helpful character",
            first_mes: "Hello",
            tags: ["helpful"],
          },
        ],
      },
      { id: "custom", name: "Mine", url: "https://example.com/cards.json" },
    );
    expect(cards).toHaveLength(1);
    expect(cards[0]).toEqual(
      expect.objectContaining({
        repositoryId: "custom",
        name: "Ada",
        data: expect.objectContaining({ greeting: "Hello" }),
      }),
    );
  });
});
