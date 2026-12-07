# AGENTS.md

Repository guidance for AI coding agents working on `wedding-planner`.

## 1. Tech Stack & Monorepo Layout

This is a **Bun** workspace monorepo (`packages/*`, `apps/*`):

- **`apps/web`** (`@wedding/web`): SvelteKit 2 + **Svelte 5 Runes**, **Tailwind CSS v4** (`@tailwindcss/vite`), **Drizzle ORM** (`drizzle-orm/mysql2` + `mysql2`), **Zod**, `jose` (HttpOnly JWT `session` cookie), `bcryptjs`, `ulid`, `qrcode`, `lucide-svelte`. Built for Node via `@sveltejs/adapter-node` (`out: "build"`).
- **`packages/shared-types`** (`@wedding/shared-types`): Shared TypeScript types (`apps/web` alias configured in `apps/web/svelte.config.js`).
- **`packages/shared-utils`** (`@wedding/shared-utils`): Pure domain utilities (`savings`, `scoring`, `milestone`, `formatters` such as `formatRupiah` and `formatDateId`).

Key paths inside `apps/web/src/`:

- `app.css` & `app.html`: Tailwind CSS v4 `@theme` design tokens, global base rules, viewport meta.
- `hooks.server.ts`: Verifies `session` JWT cookie and attaches `event.locals.user`, `event.locals.weddingId`, and `event.locals.userRole`.
- `routes/`: App pages (`dashboard`, `budget`, `savings`, `vendors`, `comparator`, `timeline`, `todo`, `guests`, `gifts`, `check-in`, `settings`, `login`, `register`, `rsvp/[code]`) and API endpoints under `routes/api/**/+server.ts`.
- `lib/components/ui/`: Shared UI primitives (`PageHeader`, `ModalSheet`, `ConfirmDialog`, `ToastBanner`, `StateView`, `HelpHint`).
- `lib/components/<feature>/`: Feature-specific subcomponents (`budget/`, `comparator/`, `gifts/`, `guests/`, `savings/`, `vendors/`), plus `CurrencyInput.svelte` and `RichTextEditor.svelte`.
- `lib/server/`: Server-only modules (`auth/`, `db/`, `jobs/dailyCron.ts`, `services/whatsapp.ts`, `constants/`, `utils/`).

---

## 2. Common Commands

From repository root (`wedding-planner/`):

```sh
bun run dev          # Start apps/web dev server (vite dev)
bun run build        # Build apps/web production bundle
bun run db:generate  # Generate Drizzle MySQL migrations
bun run db:migrate   # Run migration script (apps/web/src/lib/server/db/migrate.ts)
bun run db:studio    # Open Drizzle Studio
```

From `apps/web/`:

```sh
bun run check        # svelte-kit sync && svelte-check --tsconfig ./tsconfig.json
bun run build        # vite build
bun run preview      # vite preview
bun run db:seed      # Seed demo data (src/lib/server/db/seed_demo.ts)
```

> **Windows Note:** If `bun run --cwd apps/web ...` fails in restricted shells with `CouldntReadCurrentDirectory`, run the workspace binaries directly from `apps/web`:
> `.\node_modules\.bin\svelte-kit.exe sync`, `.\node_modules\.bin\svelte-check.exe --tsconfig .\tsconfig.json`, and `.\node_modules\.bin\vite.exe build`.

---

## 3. Backend & API Conventions

- **Auth & Authorization**: Every protected API handler must check `requireAuth`, `requireRole`, `requireOwner`, or `requireMember` from `$lib/server/utils/guards.ts` at the start of the handler.
- **Validation & Responses**: Validate JSON payloads with `zod` schemas and return consistent responses via helpers in `$lib/server/utils/response.ts` (`ok`, `created`, `err`, `unauthorized`, `forbidden`, `notFound`, `validationError`, `conflict`).
- **Database & IDs**:
  - Schema lives in `apps/web/src/lib/server/db/schema.ts` (MySQL dialect via `drizzle.config.ts`).
  - Generate primary IDs with ULID (`$lib/server/utils/ulid.ts`).
  - Do not break existing request/response shapes or table columns when modifying frontend views.
- **Environment Variables**: Template is in `apps/web/.env.example` (`DB_*`, `JWT_SECRET`, `APP_URL`, `WA_API_URL`, `WA_SESSION_NAME`, `WA_API_SECRET`, `UPLOAD_DIR`, `MAX_FILE_SIZE_MB`). Never commit `.env` or secrets.

---

## 4. Frontend, UI/UX & Accessibility Conventions

### Svelte 5 Runes & Component Structure

- Always use Svelte 5 runes (`$props()`, `$state()`, `$derived()`, `$derived.by()`, `$effect()`, `{@render ...}`).
- Remember Svelte 5 compiler rules: `{@const ...}` is only valid as a direct child of `{#snippet}`, `{#if}`, `{:else if}`, `{:else}`, `{#each}`, `{:then}`, `{:catch}`, `<svelte:fragment>`, `<svelte:boundary>`, or `<Component>`. Move intermediate computations into `$derived` in `<script>`.
- Keep route `+page.svelte` files modular by placing modals, charts, and card/list sections in `apps/web/src/lib/components/<feature>/`.
- Always reuse shared UI primitives in `apps/web/src/lib/components/ui/`:
  - `PageHeader` for page titles & top action buttons
  - `ModalSheet` for all modals/forms (handles backdrop click & `Escape` key)
  - `ConfirmDialog` and `ToastBanner` instead of native `confirm()` / `alert()`
  - `StateView` (`empty` | `loading` | `error`) and `HelpHint` for progressive guidance

### Visual System, Contrast & Language

- **Palette (`app.css`)**:
  - Background paper: Warm Ivory `#faf6ed`
  - Card surfaces: `#fefefe`
  - Primary ink / pine actions: `#15211b` / `#2c3834`
  - Brass accent (WCAG AA safe): `--wedding-primary: #735d33` (use `#5c4a28` for hover), `--wedding-muted: #5c5447`. Do not revert to low-contrast `#8f7440` or `#7e7362` for text or solid buttons.
- **Plain Indonesian Copy**: Write all UI labels, empty states, and helper text in clear, everyday Indonesian suited for couples and families—avoid technical/SaaS jargon (e.g., avoid internal terms like *Decision Making Engine*, *Master Data*, *Port 3000*, *Override*). Do not use em dashes (`—`) in UI text.
- **Clean Hierarchy**: Avoid decorative floating/eyebrow pill badges above `<h1>` and avoid endless pulsing animations (`animate-ping`).

### Mobile-First & Responsive Rules

- **Navigation (`routes/+layout.svelte`)**: Desktop renders grouped dropdown links (`Keuangan`, `Vendor`, `Persiapan`, `Tamu & Hari H`). Mobile renders a compact header, a **4-item bottom nav** (`Beranda`, `Biaya`, `Tamu`, `Jadwal`), and a **`Menu`** button opening a bottom-sheet drawer for all remaining routes.
- **Data Views**: Render stacked cards on mobile (`md:hidden`) and full tables on desktop (`hidden md:block overflow-x-auto`). Ensure zero horizontal overflow (`scrollWidth <= innerWidth`) from `360px` upward.
- **Touch & Form Ergonomics**:
  - Interactive buttons/controls must meet `>= 44px` tap height (`min-h-[44px]`; `48px` on `/check-in` for one-handed Day-H use).
  - Form inputs must use `16px` font size on mobile (`text-base sm:text-sm`) to prevent iOS Safari focus zoom.

---

## 5. Verification Checklist

Before concluding any change:

1. Run type and Svelte compiler diagnostics (`0` errors):
   - From `apps/web`: `bun run check` (or `.\node_modules\.bin\svelte-kit.exe sync` + `.\node_modules\.bin\svelte-check.exe --tsconfig .\tsconfig.json`).
2. Run production build:
   - From `apps/web`: `bun run build` (or `.\node_modules\.bin\vite.exe build`).
3. For UI changes, verify in a real browser across mobile (`375px`), tablet (`768px`), and desktop (`1280px`) viewports that there are no horizontal scrollbars, no console/runtime errors, and modals/drawers open and close properly.
