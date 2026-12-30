# Yearbook — a life in chapters

A private, browser-only keepsake builder. Make a personal yearbook from memories, photos, milestones and optional app recaps. No account, backend, analytics, API keys or paid services.

## Run

Node 22.12+; verified with Node 24.

```sh
npm ci
npm run dev          # http://localhost:5173
npm run build        # TypeScript + production bundle
npm run preview
npm test
```

The existing lockfile and `.npmrc` retain the project's installation settings.

## Visual experience

The homepage is an interactive album: ink, lilac and acid-green art direction, a CSS cover that opens, three sample moods, a spinning record, floating keepsakes, a moving memory strip and illustrated entry points for each recap category. Mood switches affect the fictional homepage cover only. Scroll reveals progressively introduce the collection; all core content remains available without animation. Motion can be paused, respects reduced-motion preferences and pauses when the document is hidden.

The reader adds layered chapter entrances, direct chapter markers and **Cinema view** with chapter-specific ambient colours. Cinema view traps keyboard focus, closes with Escape and restores scrolling and focus when closed. The original creation, storage and export flows remain intact. All new artwork is CSS and text; the homepage no longer loads the Three.js scene.

## Creation studio

All six creation screens share a compact studio layout: a desktop edition card and navigation rail, a six-step bar on tablets and phones, and dark editorial headings. Identity uses separate editing cards and a mounted live cover; Collect uses coloured prompt cards; Chapters pairs chapter controls with its preview; Style now previews the actual yearbook cover with the selected theme. Read sits in a dark gallery, while Export offers visual format choices and a dedicated download panel. The studio header opens the current edition without starting a new draft. Screen navigation restores focus and starts at the top of the page.

## GSAP motion

GSAP timelines reveal headings and stagger editing cards. ScrollTrigger introduces cards below the fold and reveals them immediately if keyboard focus arrives first. Shared selection surfaces slide between navigation steps and section tabs; a ResizeObserver keeps their geometry aligned across breakpoints. GSAP Flip animates chapter reordering without changing the stored order semantics.

Theme, accent and portrait changes reveal the live preview; typing does not restart it. Pointer devices get a small card lift, press feedback and magnetic primary buttons. Pointer effects reuse `quickTo` tweens, are scoped to the current screen and are removed when the screen or motion preferences change. Touch devices retain stable targets. All new effects respond to reduced-motion preferences, including changes made while the app is open. Motion components live under `src/components/motion`; the visual finish is in `src/styles/motion.css`.

The shared experience layer adds bounded tap blooms outside control markup, tab-content transitions, animated save/success feedback, preview loading effects and a scroll-progress line. The homepage header stays available while scrolling. The studio motion control and homepage pause control share a persistent local preference; it disables GSAP and CSS effects across the app and honours device-level reduced motion. Effects clean up on navigation and use no animation frames while idle. `experience-polish.css` adds consistent focus rings, layered panels and compact touch-friendly utilities.

## The journey

1. **Identity (skippable):** nickname, locally compressed avatar with position/zoom controls, a one-line description, interests, word of the year and accessible accent presets. An optional opening note and live cover preview.
2. **Collect:** eight optional memory prompts, each opening one focused dialog (a bottom sheet on phones). Repeated taps reopen the same entry; untouched blanks disappear on close. Text saves as you type, with optional photos/titles/captions, hide/remove and undo. Existing duplicate memories remain accessible without deleting older content. App recaps remain available through manual entry, validated screenshot uploads, local English OCR and clearly labelled HTTP(S) bookmarks. Personal-only yearbooks work without screenshots.
3. **Chapters:** reorder with accessible up/down controls, hide/show, rename and edit chapter captions beside a preview. Review confirmed facts and unconfirmed OCR suggestions in a separate section. Only usable content generates chapters. Achievements come exclusively from explicit milestones or “Something I’m proud of” memories; no inferred awards, scores or rankings.
4. **Style:** seven looks: Editorial, Scrapbook, Afterhours, Golden, Blueprint, Pop and Cinema. Seven voices: Wholesome, Funny, Roast, Nostalgic, Cinematic, Poetic and Hype. Voice changes generated cover narration, default memory titles and captions, recap captions and closing copy; authored content and chapter overrides are preserved. The live preview switches between the cover and an actual inner page. Touch swipes, arrow buttons and keyboard arrows can change looks. An optional game-inspired layer adds chapter symbols and collection numbers.
5. **Read:** personalised cover, opening note, recap cards, memories, achievements, reflections and closing. Chapter selector, keyboard navigation, touch swipes, visible previous/next controls, direct chapter markers, Cinema view and pausable autoplay. Autoplay pauses when the tab is hidden.
6. **Export:** save the first visible page as a story PNG, or download every visible chapter in order as one PDF. Both capture the same `StoryPage` used in Read, including embedded fonts, cropped portraits, photos, accents, game details and page numbers. Normal pages are 1080 × 1920; long content extends the page instead of being truncated. PDF previews can be paged through before downloading. JSON backups are available under **Your local data**.

Drafts and uploads live in this browser's IndexedDB. Resume the latest named edition from the homepage, or select/import/delete drafts through **Your local data**. Browser storage can be cleared or run out of space; save feedback reports failures and JSON provides a backup. Photos are resized to at most 1600 px and re-encoded locally, without original metadata. Screenshot originals remain available for OCR.

## Mobile and tablet layouts

Phone layouts use a compact hero collage, six-step navigation, larger touch controls, 16 px form inputs, preview shortcuts and compact theme choices. Tablet editors place previews alongside forms. Export previews appear before downloads on phones, with long pages contained in a scrollable preview. Back and Continue sit after the page content in normal document flow at every screen size. The navigation has no floating container and never covers inputs or previews; the first step omits an unnecessary disabled Back button.

The responsive browser check covers all six screens and the homepage at 320, 360, 390, 430, 600, 768, 820, 844, 1024, 1180 and 1440 px, including portrait and landscape. It verifies overflow, primary touch targets, a Chromium touch swipe, PDF downloading, preview ordering and preserved form state on rotation. Screenshots are saved under `/tmp/yearbook-responsive`. Physical-device keyboards and Safari still need device testing.

## Migration

The current JSON schema is **version 2**. `bookSchema` accepts and validates v1 files/drafts, preserving their IDs, years, facts, screenshots, milestones and timestamps while supplying defaults for new personal fields. Existing IndexedDB rows migrate on read and are saved as v2 on the next edit. No storage reset is required. Unknown versions and malformed values are rejected. JSON imports create a new local draft rather than overwriting another edition.

## Verification

Run the dev server first, then:

```sh
npx playwright install chromium
node scripts/browser-check.mjs      # original manual flow + downloads/deletion
node scripts/ocr-check.mjs          # real local worker OCR and fact confirmation
node scripts/personal-check.mjs     # personal-only flow, photos, crop, undo, persistence
node scripts/migration-check.mjs    # browser v1 draft/JSON migration
node scripts/experience-check.mjs  # tap effects, persistent motion preference, utilities
node scripts/edition-check.mjs     # voices, focused memory editor, touch gestures
node scripts/keepsake-check.mjs     # PNG/PDF, photos, order/visibility, theme and viewport parity
node scripts/layout-check.mjs       # five widths, keyboard, swipe, reduced motion, fallback
node scripts/responsive-check.mjs   # all screens at 11 sizes, touch input, orientation, export
node scripts/creative-check.mjs     # cover, moods, motion, cinema, keyboard and reduced motion
node scripts/studio-check.mjs       # identity/theme live previews, navigation and mobile shortcuts
node scripts/motion-check.mjs       # GSAP transitions, FLIP, live reduced motion and rapid navigation
```

The 17 unit tests cover validation, migration, story inclusion/order, explicit achievements, caption editing and IndexedDB round trips. Chromium browser checks cover the complete app/manual and personal-only journeys, OCR review, profile/photo persistence, chapter edits, themes, JSON backups, PNG downloads and full deletion. Layout screenshots were inspected at 360, 390, 768, 1024 and 1440 px. Export cases include long names/captions, large numbers, portrait photos, missing photos, one/many highlights, all themes and Greek/Cyrillic text. Test screenshots are written to `/tmp/yearbook-v2` and are not shipped. Test fixture images are original synthetic shapes; tests use separate browser profiles.

## Audit and design changes

The earlier review page exposed every field at once, repeated a single story layout, offered only a milestones textarea for personal content, and automatically chose the first facts for exports. The revision adds progressive editing, distinct chapter compositions, live previews, explicit export selection and clearer save/confirmation states. Mobile uses single-column editors and end-of-page navigation. The album homepage uses CSS artwork at every size, with touch-friendly mood and cover controls. Viewer/export/OCR code is lazy-loaded. Animation contexts, observers and listeners are cleaned up; homepage animations pause in background tabs.

## Limits

- OCR is optional, English-only and best-effort. Stylised text needs review or manual entry. Its worker, WASM and model are bundled locally; initial OCR assets total roughly 15 MB.
- Read and exports share a 540 px page layout that scales to fit the screen. PNGs normally render at 2× resolution; very long chapters use a lower resolution to stay within mobile canvas limits. PDF pages contain raster artwork (text is not selectable), with one full page per visible chapter and adaptive height for long content. JSON retains editable text and original saved photos; JSON import is limited to 50 MB.
- Bundled Inter supports Latin, Greek and Cyrillic. Other scripts rely on available system-font coverage. Not every writing system has been verified.
- Avatar controls support position and zoom, not freehand cropping or rotation. Memory photos use an automatic centre crop in exports. Individual memories support one photo.
- The game-inspired mode is a restrained visual option, not a game or achievement-scoring system. Chapter reordering uses buttons rather than drag and drop.
- Browser verification was performed in Chromium, not Safari/Firefox or on physical mobile devices. Large canvases and IndexedDB quotas depend on the device.
- No automatic app imports, cloud sync, public share URLs, native file-sharing integration or video export. Share downloaded files. Browser data and JSON backups are not encrypted.
- Vite still reports a size advisory for the main JavaScript chunk. The former Three.js scene is no longer included in the active app bundle. No paid dependencies or services were introduced.

## Static deployment

Nothing has been published. For Cloudflare Pages, use `npm run build`, output directory `dist`, and `NODE_VERSION=24`. Serve from the domain root, including `/ocr` and `/licenses`. No secrets, database, server routes or authentication are needed. `public/_headers` supplies baseline security headers.

## Code and assets

React, TypeScript, Vite, Tailwind, Zustand, Zod, Dexie, GSAP, React Three Fiber/Drei and Tesseract.js. Feature code is under `src/features`, shared story/schema/image logic under `src/lib`, and the visual layers in `src/styles/refinement.css`, `responsive.css`, `creative.css` and `studio.css`. The album homepage is in `src/components/landing/Landing.tsx`.

Asset notices: [public/licenses/ASSETS.md](public/licenses/ASSETS.md). All photo processing stays local. Hero geometry and abstract artwork are original; fonts and Lucide icons retain their licence notices. The supplied reference image remains a reference and is not bundled into the site.
