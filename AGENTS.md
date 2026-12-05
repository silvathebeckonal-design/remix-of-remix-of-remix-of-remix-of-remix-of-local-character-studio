<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Normalize legacy offline profile identity at the storage boundary; consuming screens use a single name so existing content survives profile-field changes.
- Keep model-connection presentation separate from the provider transport; expose unavailable connection types honestly rather than simulating authentication.
- Persist user-provider keys only in on-device storage (serializeForStorage) and strip them in exports/backups (serializeState); users expect saved keys to survive restarts, but shared files must not leak them.
- Resolve per-chat model/persona overrides before global defaults and preserve their scope through OAuth; chat configuration must not overwrite unrelated conversations.
- Provider removal must migrate active and archived model overrides without removing conversations; legacy callback URLs lead to model settings without authorization.
- Keep settings subsections in the shared dynamic settings route with a parent Outlet; every visible menu destination must resolve to a working page.
- Archive previous conversations when starting or restoring chats; new conversations must not silently destroy user content.

- Present settings through one route-backed dialog in the parent settings route, with profile context beneath it; subsection URLs remain reloadable without full-screen menus.
- Compose the chat transcript, text rendering, and composer with AI Elements while adapting existing saved message records; visual changes must not alter provider transport or history storage.
- Keep glass colors and shadows in global semantic tokens; use the standard backdrop-filter property so published Chrome rendering retains the effect.
- Every pop-up uses the shared Dialog as a floating bottom glass sheet without a blurring overlay; one sheet style keeps menus consistent and leaves the page visible.
- Chat header and composer float over the transcript (absolute) with matching content padding, so scrolled content shows through the glass instead of being cut off.
- Page tools open their menus in place instead of routing to settings, so opening a menu never swaps the page underneath.
- Bundle the UI font with the app and use it for prose and emphasis; external font availability must not change the presentation.
- Native choice and confirmation pop-ups are replaced with shared themed controls; destructive confirmations preserve the underlying screen until a decision.
- Buffer provider output before configurable client-side reply presentation; keep transport/model selection and saved-message content unchanged.
- Sheet handles own downward drag dismissal; transcript gestures regenerate only the latest assistant reply and reject vertical scrolling.
- Card catalogs use fixed-source server adapters for Risu Realm, Character Tavern and Wyvern; Chub and custom JSON feeds stay browser-direct so blocked or cross-origin sources fail honestly without an arbitrary URL proxy.
- Risu JSON download failures with status 400 fall back to its fixed CharX endpoint; stream only bounded card.json content and ignore bundled scripts/media because newer public cards are archives.
- Rank recommendations on-device from interests and user-message counts by character tags; catalog requests may contain topics, never transcripts or provider keys.
- Animate changing panels by measured height rather than scale transforms so text and controls never stretch during expansion.
- Keep character deletion in the shared storage helper; confirm before removing the card and its associated conversations.
