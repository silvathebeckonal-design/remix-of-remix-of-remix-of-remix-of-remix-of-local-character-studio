# msg.ai

A local-first character chat app built with TanStack Start, React, TypeScript, and Tailwind CSS. Profiles, characters, chats, provider keys, personas, settings, and custom card repositories are stored on the user's device. Backups exclude provider keys.

## Run locally

Requirements: Node.js 22 or newer and [Bun](https://bun.sh/).

```sh
bun install --frozen-lockfile
bun run dev
```

Open the local URL printed by Bun.

## Checks and production build

```sh
bunx vitest run --maxWorkers=2
oj typecheck -b --noEmit
bun run build
```

## Character card repositories

Home → Discover includes Risu Realm, Chub, Character Tavern, and Wyvern. Opening a card downloads it into My characters and opens its chat. Use the + source button to add a custom HTTPS JSON feed with a top-level array or a `cards` array. Entries support `id`, `name`, `tagline`, `avatar`, `tags`, `cardUrl`, and standard character-card fields such as `description`, `first_mes`, and `mes_example`.

Custom feeds and Chub are fetched directly by the browser and therefore depend on the source's access and CORS policy. No account or API key is required for catalog browsing.
