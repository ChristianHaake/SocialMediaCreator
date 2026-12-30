# SocialMediaCreator

SocialMediaCreator is a browser-based educational workshop for creating
fictional social-media posts, conversations, and timelines. It is designed for
media literacy lessons, source criticism, communication analysis, and classroom
discussion about manipulated digital content.

[Open the live application](https://smc.haak3.de)

> SocialMediaCreator is a simulation for educational use. It does not reproduce
> or connect to a real social-media platform.

## What's new in 2.1.0

| Area | Changes since 2.0 |
| --- | --- |
| Languages | French, Spanish, and Dutch join German and English. Choose a language from the flag menu. |
| Workspace | FBG-style compact header and footer; a burger menu with help, contact, project information, verification, support, and legal pages. Educator guidance appears by name in the menu and opens a dialog with keyboard focus restored on close. Mobile export actions remain reachable; a sticky heading identifies the active post. |
| Drafts | Local autosaves no longer expire after 24 hours. An unfinished Messenger message survives module switches. Browsers with Web Locks allow one writing tab at a time and hand over the saved session when it closes. |
| Projects and exports | Projects are validated before import. Stale image uploads are discarded after resets, imports, or deletion of their target. Exports capture the selected content when you start them, even if you switch modules while the file is being generated. |
| App updates | Update reloads wait for pending project operations and a successful autosave. The editor stays open if saving fails or a Messenger message is still waiting to be added. |
| Teaching resources | Localized information pages are generated as static HTML. Five German lesson pages cover source verification, cyberbullying, privacy, chat conflicts, and platform mechanics. |

[Read the 2.1.0 release notes](docs/releases/2.1.0.md)

**Live on production:** [smc.haak3.de](https://smc.haak3.de/), deployed on
9 December 2026 from `main` commit
[`b7da92c`](https://github.com/ChristianHaake/SocialMediaCreator/commit/b7da92c317e3fa225d0b4cc0b15ce4eb0f959b4c).
This includes the final navigation fixes after the original `v2.1.0` tag.

Production verification passed **138 browser tests and 66 HTTP checks**. Two
WebKit offline-emulation cases were intentionally skipped; their Chromium
counterparts passed. Source CI passed 179 unit/component tests and 208 browser
cases across Chromium, Firefox, and WebKit, with 11 documented skips.

[Production verification](docs/PRODUCTION-VERIFICATION-2026-12-09.md) ·
[Usability checks and limits](docs/USABILITY-2.1.0.md) ·
[Stage for upcoming changes](https://stage.smc.haak3.de/)

## Product overview

Screenshots captured directly from production on 9 December 2026 using fictional
example content. Desktop: 1440 × 1000; mobile: 390 × 844 viewport, with a full-page
preview showing the project/export actions and footer.

![Production desktop workspace with flag language picker and compact header](docs/assets/social-media-creator-desktop.png)

<img src="docs/assets/social-media-creator-mobile.png" width="390" alt="Production mobile preview with project save/load, export dropdown and compact footer" />

[Desktop burger menu](docs/assets/social-media-creator-desktop-menu.png) ·
[Mobile burger menu with educator guidance](docs/assets/social-media-creator-mobile-menu.png)

SocialMediaCreator ships three editable simulation modules:

| Module | Release features |
| --- | --- |
| **Photo Post** | Chronological feeds with multiple posts, profile images, captions, reactions, comment threads, replies, image carousels, simulated video thumbnails, alt text, and comment-focused views. |
| **Messenger Chat** | Two-sided fictional conversations with editable profiles, profile images, free timestamps, online states, seen indicators, message assignment, and keyboard-friendly message ordering. |
| **Microblog** | Independent feeds or connected threads with display names, handles, timestamps, reactions, reposts, likes, comment threads, replies, and long-text indicators. |

Release-level capabilities:

- **Local-first workflow:** no account, no upload endpoint, no server-side
  content storage.
- **Five-language UI:** German, English, French, Spanish, and Dutch for editors,
  previews, dialogs, verification, and content pages.
- **Responsive editing:** desktop split workspace plus mobile editor/preview
  switching.
- **Live preview:** the same preview components are used for editing and export
  rendering.
- **Themes:** Light, Dim, and Dark appearance per simulation module.
- **Timeline control:** automatic chronological sorting with newest-first or
  oldest-first ordering where timelines apply.
- **Undo and redo:** the action bar undoes and redoes content changes in the
  active module.
- **Exports:** PNG, JPG, and A4 PDF export for every module.
- **Visible simulation labels:** every exported image and PDF page carries a
  non-removable educational simulation label.
- **Image provenance marker:** PNG and JPG exports include a locally
  verifiable SocialMediaCreator origin marker.
- **Project archives:** `.smc` import and export stores the active module,
  configuration, and optimized images together.
- **Auto-save:** the active working session is saved locally in IndexedDB and
  can be cleared from the app.
- **PWA support:** installable app shell, offline support, and update prompts
  via service worker.
- **Image handling:** oversized uploads are validated by file content and
  reduced automatically before project storage where possible.
- **Accessibility:** semantic tabs, keyboard navigation, focus handling in
  dialogs, and mobile-safe controls.

## Classroom workflow

1. Choose **Photo Post**, **Messenger Chat**, or **Microblog** and edit the
   fictional example. On a narrow screen, switch between the editor and preview.
2. Save an `.smc` file from the preview actions to keep an editable copy of the
   active module and its images. Use the load action to reopen it. Add any
   unfinished Messenger message to the conversation before saving the file.
3. Export PNG, JPG, or A4 PDF to share a labeled simulation. Use **Verify** in
   the header menu to check the origin marker in a PNG or JPG.

## Educational and safety model

The application uses fictional default profiles and clearly labels the
generator and every exported result as a simulation. Before image or PDF
export, users must acknowledge the educational purpose and terms of use.

PNG and JPG exports also contain a locally verifiable origin marker. The
verification page can identify an intact marker or detect subsequent byte-level
changes. This marker is an educational provenance hint, not cryptographic proof
that an image is authentic or unmodified in every possible sense.

Guidance for educators, responsible-use recommendations, terms of use, privacy
information, and the legal notice are available from the burger menu. Educator
guidance is listed by name below Help; it no longer occupies a separate header
button. The footer provides Support, More Apps, and GitHub links.

## Privacy and local processing

Post content, uploaded images, and project configurations are processed in the
browser. The application has no user accounts, content database, or server-side
storage for created simulations.

The active session is continuously auto-saved to the local browser database (IndexedDB)
and can be cleared by the user at any time. Saved sessions have no automatic expiry.
Browsers may remove website data; download an `.smc` file for a durable backup.

Images are represented by local object URLs. Saved `.smc` project archives
include WebP-optimized copies of the active module's images. Archive creation
and loading happen locally. The selected language and export acknowledgement
are stored in `localStorage`.

The production site is served through Cloudflare Workers and uses Cloudflare
Web Analytics. Cloudflare therefore processes technical connection and
statistical data as described in the
[privacy policy](https://smc.haak3.de/datenschutz).

## Project files

The primary project format is a ZIP-compatible **SMC archive version 1**:

- stores the active module's Config V6 data and optimized images
- limits source images to 5 MB and 4096 pixels per edge
- stores images at a maximum edge of 2048 pixels, normally as WebP with PNG
  fallback where browser WebP encoding is unavailable
- limits total uncompressed project data to 25 MB
- rejects unknown, unsafe, oversized, or invalid entries before replacing state
- imports Config V5 projects and migrates them to German Config V6 projects
- continues to import image-free Config V6 JSON files

The complete format and validation contract is documented in
[Project archive format](docs/PROJECT-ARCHIVE.md).

## Local development

### Requirements

- Node.js `>=22.12.0 <23`
- npm `>=10 <11`

### Setup

```bash
npm ci
npm run dev
```

Vite prints the local development URL after startup.

Playwright browsers are required before running the E2E suite for the first
time:

```bash
npx playwright install chromium firefox webkit
```

## Commands

| Command | Purpose |
| --- | --- |
| `npm run dev` | Start the Vite development server |
| `npm run build` | Type-check and create the production bundle |
| `npm run preview` | Serve the production bundle locally |
| `npm test` | Run unit and component tests with Vitest |
| `npm run lint` | Run ESLint |
| `npm run test:e2e:chromium` | Run the fast Chromium-only Playwright suite used by CI |
| `npm run test:seo` | Check generated routes, localization, and metadata after building |
| `npm run test:e2e` | Run Playwright tests in Chromium, Firefox, and WebKit |
| `npm run verify` | Run tests, lint, build, and the complete E2E suite |
| `npm run deploy` | Deploy the static application with Wrangler |
| `npm run deploy:stage` | Deploy the built application to the separate stage Worker |
| `npm run smoke:production` | Validate the production deployment |

To smoke-test another deployment:

```bash
npm run smoke:production -- https://example.workers.dev
```

## Architecture and stack

SocialMediaCreator is a static single-page React application. Module state and
uploaded image references remain in browser memory. Markdown content pages are
rendered to HTML at build time, and exports are rendered from the same preview
components used by the editor.

The source tree is organized by responsibility:

```text
src/
  app/          application shell, routing, dialogs, project image lifecycle
  features/     Photo Post, Messenger, Microblog, and verification modules
  shared/       reusable editor components and browser-side utilities
  domain/       serialized state types, defaults, and field constraints
  i18n/         typed five-language dictionaries and locale provider
  content/      bundled Markdown pages
  styles/       ordered base, preview, content, and responsive layers
```

Core technologies:

- React 19 and TypeScript
- Vite
- Vitest and Testing Library
- Playwright
- `html-to-image` and jsPDF
- React Markdown
- Cloudflare Workers Static Assets

The production build generates static HTML for editorial pages, localized URLs,
an XML sitemap, redirects and a 404 page. Cloudflare serves these assets with
security and caching headers from `public/_headers`.

## Documentation

- [Changelog](CHANGELOG.md)
- [Coding plan](docs/planning/Codingplan.md)
- [UI and UX plan](docs/planning/UI-Design-Entwurf.md)
- [Cloudflare deployment](docs/CLOUDFLARE.md)
- [SEO baseline and monitoring](docs/SEO-MONITORING.md)
- [Stage handoff and release gates](docs/STAGE-HANDOFF.md)
- [Redesign verification and remaining gates](docs/UI-OVERHAUL.md)
- [UI acceptance checks for issue #59](docs/UI-ACCEPTANCE.md)
- [Project archive format](docs/PROJECT-ARCHIVE.md)
- [PDF image rendering and iPad acceptance](docs/PDF-IMAGE-EXPORT.md)
- [Software stack audit](docs/STACK-AUDIT.md)
- [Educational and transparency concept](docs/planning/BILDUNGS-UND-TRANSPARENZKONZEPT.md)

## License

SocialMediaCreator is licensed under the
[GNU General Public License v3.0 only](LICENSE).
