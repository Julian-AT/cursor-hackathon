# Grok Build Hackathon Vienna

> The event site and project submission for the Grok Build Hackathon Vienna: 300 builders, one day, AI agents that work.

![Next.js 16](https://img.shields.io/badge/Next.js-16-000000?style=flat-square&logo=nextdotjs&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)
![Tailwind CSS 4](https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)
![Neon Postgres](https://img.shields.io/badge/Neon-Postgres-00E599?style=flat-square&logo=postgresql&logoColor=white)
![AI SDK 7](https://img.shields.io/badge/AI_SDK-7-111111?style=flat-square&logo=vercel&logoColor=white)
[![MIT License](https://img.shields.io/badge/license-MIT-ededed?style=flat-square)](LICENSE)

[![The Grok Build Hackathon Vienna homepage: the WU Library & Learning Center drawn in ASCII characters under the Grok Build logo](docs/assets/readme/hero.webp)](https://www.cursoraustria.com)

The Grok Build Hackathon brings 300 builders to the WU Library &
Learning Center in Vienna on Friday, December 18, 2026, to build AI agents in
one day across four tracks: business workflows, life sciences and biology,
chemistry and engineering, and Web3. This repository holds the event page and
the form teams use to submit what they built.

Teams submit at `/submit`: they sign in with GitHub, pick their repo, and answer
a short form, one question per screen. While they answer, the repo is read in
the background to suggest answers and to write a few questions about the agent
they built and how they used Grok Build.

**Live site:** [www.cursoraustria.com](https://www.cursoraustria.com) · **Tickets:** [luma.com/spacexai-vienna](https://luma.com/spacexai-vienna)

## Workspace

| Area | Responsibility |
| --- | --- |
| [src/app/](src/app) | Routes: the event page, `/submit`, auth and submission API routes, sitemap and icons |
| [src/components/sites/verity/](src/components/sites/verity) | Event page sections, ASCII venue and birds, smooth scroll |
| [src/components/submit/](src/components/submit) | Submission flow: repo picker, question screens, review |
| [src/components/ui/](src/components/ui) | shadcn/ui primitives on Base UI |
| [src/lib/submission/](src/lib/submission) | Questions, answer validation, repo analysis, suggestions, deadline |
| [src/lib/github.ts](src/lib/github.ts) | GitHub REST and GraphQL calls with the user's token |
| [src/db/](src/db) and [drizzle/](drizzle) | Drizzle schema and migrations |
| [tests/](tests) | Vitest unit tests for the pure logic |
| [docs/plans/](docs/plans) | Decisions and open items per feature |

## Submission flow

| Step | What happens |
| ---: | --- |
| 1 | Sign in with GitHub (Better Auth, default scopes, public repos only) |
| 2 | Pick the team's repo by account or org, or paste a link to a teammate's repo |
| 3 | Answer seven general questions; suggestions stream in from the repo's README, files and contributors, accepted with Tab |
| 4 | Answer five or six questions written for this repo, about the agent and about Grok Build, generated from the packed repo with [Repomix](https://github.com/yamadashy/repomix) |
| 5 | Review every answer, submit, and edit until the build ends at 18:00 |

Each submission is stored as JSON with the exact wording of every question
next to its answer, so the judges see what each team was asked.

## Development setup

### Prerequisites

| Requirement | Used for |
| --- | --- |
| Node 24 and npm | Install, dev server, build, and checks |
| A [Neon](https://neon.tech) Postgres database | Users, sessions, submissions, and the analysis log |
| A [GitHub OAuth App](https://github.com/settings/developers) | Sign-in; callback `http://localhost:3000/api/auth/callback/github` |
| An OpenAI API key | Suggestions and repo-specific questions |

Put these in `.env.local`:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon connection string |
| `BETTER_AUTH_SECRET` | A random secret, e.g. `openssl rand -base64 32` |
| `BETTER_AUTH_URL` | `http://localhost:3000` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | From the OAuth App |
| `OPENAI_API_KEY` | OpenAI key |
| `NEXT_PUBLIC_SITE_URL` | Optional; the canonical origin for metadata |

Then:

| Order | Step | Command |
| ---: | --- | --- |
| 1 | Install | `npm install` |
| 2 | Create the tables | `npm run db:migrate` |
| 3 | Run | `npm run dev` |
| 4 | Checks | `npm run check` (lint, typecheck, tests, build) |

Open [http://localhost:3000](http://localhost:3000) for the event page and
[http://localhost:3000/submit](http://localhost:3000/submit) for the
submission flow. The event page works without any environment variables.

## Stack

| Layer | Technology |
| --- | --- |
| App | Next.js 16 App Router, React 19, TypeScript strict |
| UI | Tailwind CSS 4, shadcn/ui on Base UI, HugeIcons and Lucide, Devicon language logos |
| Auth | Better Auth with GitHub OAuth |
| Data | Neon Postgres, Drizzle ORM |
| AI | AI SDK 7 with OpenAI structured output, Repomix for packing repos |
| Tests | Vitest |
| Deploy | Vercel |

## Design principles

- The submission is never blocked by AI: if analysis fails or is rate limited, fixed fallback questions take over.
- Repo content is data, not instructions: model output is schema-constrained and the model has no tools.
- The server re-checks everything the client sends: repo ownership, visibility, the deadline, and every answer.
- One question per screen, keyboard first: Enter to continue, arrow keys to move, letter keys to pick.
- The event page stays static and fast; only `/submit` is dynamic.

## License

Available under the [MIT License](LICENSE). The project started from the
[AI Website Cloner Template](https://github.com/JCodesMore/ai-website-cloner-template).
Language logos are from [Devicon](https://devicon.dev) (MIT, see
[public/languages/LICENSE-devicon.txt](public/languages/LICENSE-devicon.txt)).

<p align="center">
  <a href="https://github.com/julian-at"><img src="https://github.com/julian-at.png?size=104" width="52" height="52" alt="Julian" style="border-radius: 50%;" /></a>
</p>
