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

Single Next.js 16 (App Router) app — no monorepo, no workspaces. All source lives under `src/` (the README's `app/page.tsx` references are stale create-next-app boilerplate).

## Commands

- `npm run dev` — dev server on :3000. Next 16 uses Turbopack by default.
- `npm run build` — production build; also runs the TypeScript check.
- `npm run lint` — ESLint flat config (`eslint.config.mjs`), no path args; lints the whole repo.
- No test suite and no `typecheck` script exist. For a fast type check use `npx tsc --noEmit` (verified passing).

## Environment

`.env` is gitignored and required at runtime: `BETTER_AUTH_SECRET`, `BETTER_AUTH_URL`, `BETTER_AUTH_DB_URL` (MongoDB connection string). The auth server code builds a `MongoClient` at module import, so API auth routes throw if the vars are missing. Never commit `.env`.

## Auth (better-auth + MongoDB)

- Server config: `src/app/lib/auth.ts` — better-auth with `@better-auth/mongo-adapter`. **Server-only**: the Mongo client is created at module scope; never import this file in a client component.
- Route handler: `src/app/api/auth/[...all]/route.ts` — the single catch-all better-auth endpoint (`toNextJsHandler`).
- Client: `src/app/lib/auth-client.ts` — gotcha: `authClient` honors `BETTER_AUTH_URL`, but the re-exported `signIn`/`signUp`/`useSession` come from a *second* `createAuthClient()` with no baseURL (falls back to `http://localhost:3000`). Prefer `authClient` for anything that must respect the env var.

## Tailwind CSS v4

No `tailwind.config.*` and no `postcss.config.*` — do not add them. The CSS loader is wired in `next.config.ts` under `turbopack.rules` (`@tailwindcss/turbopack`). Styles come from `@import "tailwindcss"` in `src/app/globals.css` (v4 CSS-first syntax, not v3 `@tailwind` directives).

The site is **light-mode only**: `globals.css` sets `color-scheme: light` and redefines the `dark` variant to require a `.dark` ancestor class (which this app never adds), so any `dark:` utility is inert. Don't add dark styling without asking the user.

## Other

- Path alias: `@/*` → `src/*` (tsconfig `paths`).
- Commit `AGENTS.md` along with your work — `next dev` regenerates the marked blocks above and leaves the tree dirty otherwise.
- Next.js 16 differs from older versions; bundled docs live at `node_modules/next/dist/docs/` (see the block above).
