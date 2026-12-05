# Complete offline menus and model connections

- [x] Add local/custom endpoints and multiple API providers with connection testing and model discovery.
- [x] Replace chat styles with the model settings menu; implement global defaults and per-chat overrides.
- [x] Complete compact settings hierarchy, personas, appearance, content controls, privacy and local data tools.
- [x] Add functional Chats / Gallery and Recent / Liked / Mine filters and home character categories.
- [x] Verify mobile/desktop menus and live local-model replies; run regression tests.
- [x] Replace service sign-in with direct provider API keys.
- [ ] Verify hosted-provider replies with the user's credentials (blocked: no provider keys supplied).

# Reference UI redesign

- [x] Match reference home grid, chat list, profile, and conversation sizing.
- [x] Add liquid-glass floating navigation, filter pills, and windowed settings.
- [x] Verify populated mobile/desktop screens and existing menu actions.

# Interface polish and free-tier providers

- [x] Remove the duplicate fourth navigation tab and OpenRouter connections.
- [x] Polish shared navigation, forms, lists, settings, and mobile layouts.
- [x] Make Google AI Studio / Gemini and Groq free-tier key options easy to find.
- [x] Verify navigation and key settings on mobile and desktop; run regression tests (27 passed).

# Character AI parity pass

- [x] Keep saved keys after restart; Onest font; font size setting; consistent rounding.
- [x] Floating bottom glass sheets; persona button opens chat options; content no longer cut off.
- [x] Obsidian-style symbol pairing; long-press delete menus; import card opens picker; remove credits and the made-characters tab.

# Chat consistency and source delivery

- [x] Bundle consistent Onest typography; fix mobile symbol pairing and message alignment.
- [x] Replace native selectors/confirmations; draggable glass handles and scroll-edge fades.
- [x] Distinguish Continue/Send; swipe to regenerate; buffered replies with adjustable delay and typing speed.
- [x] Verify chat and menus and run regression tests.
- [x] Deliver an inspected complete source ZIP.

# Downloadable card catalogs and remaining interface cleanup

- [x] Browse Risu Realm, Chub, Character Tavern, and Wyvern on Home; download cards when opened. Chub shows an honest connection-block error when unavailable.
- [x] Add persistent custom JSON repositories without JannyAI.
- [x] Hide scrollbars, simplify headings and text, and redesign the profile editor as a bottom sheet.
- [x] Verify Risu Realm, Character Tavern, Wyvern and custom downloads, menus, mobile layout, and 47 regression tests.

# Navigation, creation sheets and settings refinement

- [x] Remove profile Characters/Likes/Interactions content and the Liked chat filter; restore Credits.
- [x] Replace the persona tab with a plus-triggered bottom sheet for Persona and Character editors.
- [x] Add a persistent UI size slider independent of font size.
- [x] Standardize thick icons, concise wording, hidden scrollbar hints, headings and settings sheets.
- [x] Verify the creation flow, independent size controls, settings menus and mobile/desktop layouts; run regression tests (50 passed).

# Profile libraries and interaction consistency

- [x] Match model-toggle rounding, restore (msg.ai) heading, remove Credits and profile bounce.
- [x] Organize settings tabs and profile Personas / Favorites / Downloaded with deletion.
- [x] Add remote-card long-press/download/favorite actions, guard optional avatar failures, fix compact-screen clipping and bottom-sheet fades; verify live Risu, Tavern and Wyvern downloads.
- [ ] Reproduce the reported failed card download (blocked: awaiting source/card from the user; Chub currently returns upstream 403).
- [x] Add expanding tab animations, pull-to-refresh and interest/chat-biased recommendations.
- [x] Make the empty composer single-row with smooth expansion; verify populated mobile/desktop flows and 54 passing tests.
