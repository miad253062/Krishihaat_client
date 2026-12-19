<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->

# Repository notes

Single Next.js 16.5 (App Router, Turbopack) app — no monorepo, no workspaces. All source lives under `src/` (the README's `app/page.tsx` references are stale create-next-app boilerplate).

Routes: `/` renders `HeroSection` + `HowItWorks` (both in `src/components/`); `/login` and `/register` live in the `(auth)` route group (the group name is **not** in the URL); `/about`, `/batches`, and `/batches/[id]` are real content pages; `/payment/{success,fail,cancel}` exist as directories with **no** `page.tsx` yet.

## Dashboard

- `src/app/dashboard/layout.tsx` is `"use client"`: it redirects to `/login` when signed out and renders the role sidebar from the `navByRole` map. **Nothing server-side checks roles** — any logged-in user can open any `/dashboard/...` URL directly; only the sidebar links are role-filtered. Add your own role guard when building privileged pages.
- `/dashboard` (the root) redirects by role to `/dashboard/user`, `/dashboard/operator`, or `/dashboard/admin`.
- The admin sidebar already links `/dashboard/admin/{users,crops,batches,orders}` and operator equivalents; most of those directories don't exist yet and 404 until you create the `page.tsx`. Links already present in `navByRole` need no nav edit — add only genuinely new destinations there.

## Commands

- `npm run dev` — dev server on :3000; auto-loads `.env`.
- `npm run build` — production build; also runs the TypeScript check.
- `npm run lint` — ESLint flat config (`eslint.config.mjs`), no path args; lints the whole repo. Passes.
- No test suite and no `typecheck` script exist. For a fast type check use `npx tsc --noEmit`.
- **Pre-existing failure:** `npm run build` and `npx tsc --noEmit` fail type checking with `... is not a module` plus paired `__InvalidParamMatchingKeys` errors from `.next/types/validator.ts`. Sole cause: the two 0-byte files inside the ZWSP `src/app/batches​/` directory (below) — `about/` and `batches/` are real pages now. Ignore these when verifying your own change; `npm run lint` passes and `next dev` compiles fine.

## Zero-width space in directory names (landmine)

Two route directories contain a literal U+200B (ZWSP) between the name and the slash — invisible in editors and `ls` output:

- `src/app/batches​/` (git sees it as `src/app/batches\342\200\213/`)
- `src/app/payment/cancel​/`

They are dead duplicates: the real ASCII route `src/app/batches/` exists, so the Navbar's `href="/batches"` works — but the ZWSP copies are 0-byte and are what breaks `npm run build`. Never copy these paths out of terminal output; create new routes with plain ASCII names, and check with the user before renaming or deleting these (they may be WIP).

## Environment

`.env` is gitignored (`.env*`) and loaded automatically by `next dev`/`next build`. Required vars: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_DB_URL` (MongoDB connection string), `GOOGLE_CLIENT_ID` + `GOOGLE_CLIENT_SECRET` (the "Continue with Google" button on /login), `NEXT_PUBLIC_IMGBB_API_KEY` (ImgBB API key for the register form's avatar upload — `NEXT_PUBLIC_` so it reaches the browser, where the upload runs; intentionally visible to clients). The auth server code builds a `MongoClient` at module import, so API auth routes throw if the vars are missing. Never commit `.env`.

## Auth (better-auth + MongoDB)

- Server config: `src/app/lib/auth.ts` — better-auth with `@better-auth/mongo-adapter`. **Server-only**: the Mongo client is created at module scope; never import this file in a client component. `emailAndPassword.enabled` is **false by default** (it is set to `true` here), and `minPasswordLength` defaults to 8 (set to `6` to match the register form's rule). Google sign-in is configured here via `socialProviders.google` (reads `GOOGLE_CLIENT_ID`/`GOOGLE_CLIENT_SECRET`). The DB is selected explicitly via `client.db('krishihaat')` — the connection string's default DB is *not* used (deliberately moved off the shared `test` DB); don't "simplify" it back to `client.db()`. `databaseHooks.user.create.before` sanitizes the sign-up `role`: only `user` and `operator` survive, anything else (e.g. `admin`) is forced to `user` — required, it's a privilege-escalation guard.
- Route handler: `src/app/api/auth/[...all]/route.ts` — the single catch-all better-auth endpoint (`toNextJsHandler`).
- Avatars: the register form optionally uploads a photo to ImgBB (`src/app/lib/imgbb.ts` → `NEXT_PUBLIC_IMGBB_API_KEY`) and passes the URL as `image` to `signUp.email`. `Navbar` shows it via `useSession()`; when there's no image it shows the first letter of the user's name instead.
- Profile page: `src/app/dashboard/profile/page.tsx` — logged-in users edit name, district/upazila + delivery line and photo via `authClient.updateUser`. `upazila` is an `additionalField` in `auth.ts` (keep `input: true`); the delivery line maps to the `address` field; `email` is display-only (better-auth rejects email updates). The 64-district data is shared from `src/app/lib/districts.ts` (export `districtsByDivision`, grouped by division — used by both the register form and the profile page).
- Client: `src/app/lib/auth-client.ts` — a single `authClient` (the `signIn`/`signUp`/`useSession` exports are destructured from it). It intentionally passes **no `baseURL`**: in the browser better-auth resolves it to `window.location.origin`, so it works on any host. Don't add `process.env.BETTER_AUTH_URL` here — non-`NEXT_PUBLIC_` vars aren't inlined into client bundles and would hardcode `localhost:3000` in production.

## Tailwind CSS v4

No `tailwind.config.*` and no `postcss.config.*` — do not add them. The CSS loader is wired in `next.config.ts` under `turbopack.rules` (`@tailwindcss/turbopack`). Styles come from `@import "tailwindcss"` in `src/app/globals.css` (v4 CSS-first syntax, not v3 `@tailwind` directives).

The site is **light-mode only**: `globals.css` sets `color-scheme: light` and redefines the `dark` variant to require a `.dark` ancestor class (which this app never adds), so any `dark:` utility is inert. Don't add dark styling without asking the user.

## Other

- Path alias: `@/*` → `src/*` (tsconfig `paths`).
- Types: all shared types live in **`src/types/index.ts`** — import them via `@/types` (e.g. `RegisterForm`, `ProfileUser`, `MenuUser`, `Role`, `FieldErrors<K>`); don't re-declare the same shapes per page (a page-local type for a page-specific shape is fine). Note `Role` is only `"user" | "operator"` — there is no `"admin"` member even though the dashboard layout branches on `admin`, so don't type admin-only things as `Role`.
- Forms: shared Tailwind class strings for the login/register pages live in `src/components/formStyles.ts` — extend that file rather than duplicating class strings in a page.
- Images: real assets (logo, hero photos) are imported from `src/assets/images/` via `@/assets/...`; `public/` still holds only unused create-next-app SVGs.
- Toasts: **react-toastify** — `src/components/Toast.tsx` is a thin client wrapper around `<ToastContainer />` (mounted in the root layout, so toasts survive `router.push()` navigation; its CSS is imported there). Call `toast.success("...")` from `toast` (`react-toastify`) in any client code — don't build a custom toast.
- Commit `AGENTS.md` along with your work — `next dev` regenerates the marked blocks above and leaves the tree dirty otherwise.
- Next.js 16 differs from older versions; bundled docs live at `node_modules/next/dist/docs/` (see the block above).
