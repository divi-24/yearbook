# Yearbook

A private, browser-only annual recap builder, built with React, Vite, TypeScript, Tailwind, GSAP, React Three Fiber / Drei, Zustand, Zod, Dexie and Tesseract.js. No accounts, API keys, backend, analytics, or paid services.

## Run locally

Use Node 22.12+ (verified with Node 24).

```sh
npm ci
npm run dev
```

Open http://localhost:5173. The lockfile pins dependencies; `.npmrc` enables the install mode used for this project.

```sh
npm run build       # TypeScript checks and production bundle
npm run preview     # serve the production build
npm test            # schema, story and IndexedDB tests
```

## What works

- Responsive reference-inspired homepage, fictional sample, rounded 3D hero cards with crisp DOM text, animated chrome asterisk, CSS fallback, reduced motion and offscreen rendering suspension.
- Complete collect → review → style → viewer → export workflow. Category tiles select the relevant collection category.
- Manual highlights, decoded/size-limited PNG/JPEG/WebP uploads, editable English OCR text and explicitly unconfirmed suggestions. The optional OCR worker, WASM and English model are bundled and served locally; images never leave the browser.
- Safe HTTP(S) bookmarks, labelled as bookmarks. No automatic integrations or authenticated scraping.
- Editable facts, categories and captions; confirmation, visibility, duplicate hints, personal milestones, consistent year validation.
- Three themes, three local-template tones, keyboard chapter navigation, optional pausable autoplay.
- IndexedDB drafts, resume/delete, JSON backup and validated import. Drafts belong to the current browser and can be lost when browser data is cleared.
- Deterministic 1080 × 1920 Story, 1080 × 1080 square, and variable-height combined poster PNGs. The preview is generated from the exact export canvas. Story uses the first three visible facts; square uses the first; poster contains all visible facts and milestones. Hide/reorder by editing your collected highlights (delete and re-add to change order).

## Verification

The following browser scripts require the dev server to be running:

```sh
npx playwright install chromium
node scripts/browser-check.mjs
node scripts/ocr-check.mjs
node scripts/export-check.mjs
```

Verified in Chromium: desktop 1440px and mobile 390px, manual creation, editing/hiding, theme/tone changes, keyboard chapter navigation, reload/resume, PNG/JSON downloads, deletion, screenshot upload and real worker OCR with review/confirmation. No runtime errors in these checks. The export check renders all nine theme/format combinations with a long name, large value and milestones. Unit tests cover validation, confirmed facts, captions and IndexedDB round trips. Temporary visual-review screenshots go to `/tmp`.

## Deploy to Cloudflare Pages

Deployment is intentionally not performed. Create a Pages project connected to this repository, using `npm run build` as the build command and `dist` as the output directory. Set `NODE_VERSION` to `24`. The app uses in-memory screen navigation and needs no server routes or secrets. All assets, including `/ocr`, must be served from the domain root. `_headers` supplies baseline security headers.

## Limits and design notes

- OCR is English-only and best-effort. Stylised recaps may need manual entry; cancellation and manual fallback are available. Initial OCR loads roughly 15 MB of local static assets.
- No automatic app imports, public sharing links, video export or cloud synchronization. Native file sharing is not implemented; use downloaded files.
- Export layouts wrap text and cap displayed lines with ellipses where necessary. JSON preserves the full validated text. Exceptionally tall posters may exceed a browser's available canvas memory; hide highlights or use a smaller format.
- The hero uses original stylised geometry and icons rather than the reference image's photorealistic objects. The share preview uses an original abstract collage. Heavy WebGL and OCR code are lazy-loaded. The Three.js chunk still produces Vite's size advisory.
- Browser data is not encrypted; use a trusted browser profile. JSON backups can include screenshots and should be treated as personal files.

## Structure and licences

`src/components` contains shared UI and hero; `src/features` contains collection, review, themes, viewer and export; `src/lib` contains schemas, local storage, adapter contract and story templates. Asset licence notices live in [public/licenses/ASSETS.md](public/licenses/ASSETS.md). The supplied reference image is not included in the site bundle.
