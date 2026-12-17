<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# Grok Build Hackathon Vienna

## What This Is
The event site (`/`) and the project submission flow (`/submit`) for the Grok Build Hackathon Vienna on December 18, 2026. Live at https://www.cursoraustria.com. See `README.md` for setup and `docs/plans/` for decisions and open items.

## Tech Stack
- **Framework:** Next.js 16 (App Router, React 19, TypeScript strict)
- **UI:** shadcn/ui (Base UI primitives, Tailwind CSS v4, `cn()` utility); HugeIcons on the event page, Lucide in `/submit`
- **Data:** Neon Postgres with Drizzle; Better Auth with GitHub OAuth
- **AI:** AI SDK 7 with OpenAI; Repomix packs repos for analysis
- **Deployment:** Vercel, from `main`

## Commands
- `npm run dev` — Start dev server
- `npm run build` — Production build
- `npm run lint` — ESLint check
- `npm run typecheck` — TypeScript check
- `npm run test` — Vitest
- `npm run check` — Run lint + typecheck + test + build
- `npm run db:generate` / `npm run db:migrate` — Drizzle migrations

## Code Style
- TypeScript strict mode, no `any`
- Named exports, PascalCase components, camelCase utils
- Tailwind utilities or scoped CSS; avoid inline styles unless behavior needs dynamic values
- 2-space indentation
- Responsive: mobile-first

## Project Structure
```
src/
  app/                  # Routes: /, /submit, API routes, metadata
  components/
    ui/                 # shadcn/ui primitives
    sites/verity/       # Event page sections
    submit/             # Submission flow
  db/                   # Drizzle schema and client
  lib/                  # GitHub, session, site facts, submission logic
public/                 # Fonts, images, OG images, language logos
drizzle/                # Migrations
tests/                  # Vitest unit tests
docs/plans/             # Decisions, done, open, next per feature
```

## Pitfalls
- `npx shadcn add` installs the unrelated npm package `cn` and imports from `"cn"`. After every add: `npm uninstall cn`, point the import at `@/lib/utils`, and check `git diff` on existing `src/components/ui` files.
- Portalled popups (Select, Combobox) render outside the `.dark` wrapper in `SubmitShell`; give them the `dark` class themselves.
- `next.config.ts` keeps `repomix` in `serverExternalPackages` and ships the tree-sitter `.wasm` files to the analyze route; keep both when that route changes.
