# AGENTS.md - Studio Eighty7

## What this is
Studio Eighty7 helps artists listen to tracks, explore services, write hooks and request sessions. The React site and Express API share this workflow. Read scoped AGENTS files for local conventions; root boundaries always apply.

## Stack
React 19, Vite 6, Tailwind 4, TypeScript 5.8, Express 4, Node and npm (verified on Node 26). WordPress provides content. Hosting configuration is external.

## Commands
From the root, install both packages. Run the two dev servers in separate terminals. No provider keys are needed to verify builds. The API reads optional keys from its working directory; see `server/.env.example`.
```bash
npm ci                        # Frontend dependencies
npm --prefix server ci        # API dependencies
npm run dev                   # Start dev server on port 3000
npm run dev:api               # Express on port 8787
npm run verify                # Node tests, frontend type check and both builds
npm run build                 # Build for production
node tests/browser/journey.mjs # Separate offline Chrome journey; build first
node tests/browser/booking.mjs # Synthetic contact responses; build first
npm run preview               # Preview production build
```

Run individual Node tests by filename, for example `node --test components/player/playback.test.ts`. The browser journeys run separately from verify against the production build on Node 26. They intercept all page requests before navigation and use synthetic fixtures. Booking responses are synthetic and enabled only in `tests/browser/booking.mjs`; the other journeys reject contact requests. Set `CHROME` to your Chrome or Chromium executable (default `google-chrome-stable`) and optionally `SHOTS` to an existing screenshot directory. There is no lint, formatting check or repository CI. Add regression tests for changed behavior. The legacy setup script expects obsolete mocks. Live Hook Lab evaluations spend provider credit and were not run. Starting Vite alone is local; opening the app requests WordPress content. Preview checks the static build only.

## Conventions
- TypeScript strict mode is enabled on the server only. Keep new code typed.
- Use functional components with `React.FC`
- Absolute imports via `@/` alias (e.g., `import { Service } from '@/types'`)
- All components in `components/` directory
- Put frontend API clients in `services/`. The existing contact form posts directly.
- Type definitions in `types.ts`
- Static content in `constants.ts`
- Environment: secrets live only in the server's ignored .env (`DEEPSEEK_API_KEY`, `GEMINI_API_KEY`). The frontend calls `/api/*` and never sees a key.

## Boundaries
- Require explicit approval for each push, PR, merge, production operation, paid call or destructive action. Only local plan and ticket commits on ticket branches are preapproved.
- Run `vet-dependency` before dependency changes. Leave generated outputs and shipped migrations alone.
- Get plan approval before changing personal data handling, public interfaces, storage, auth, permissions, money or security settings. Run `review-change` and `security-pass` for those changes.
- Never commit `.env.local` or any `.env.*` files
- Never expose API keys to the frontend bundle (no Vite `define`, no `VITE_` secrets). DeepSeek and Gemini are called from `server/hookProviders.ts`
- WordPress content is public. Use fixtures for isolated checks. Keep credentials and personal information out of commits, logs and examples.
- Booking handles personal data. The current API logs contact details and reports success without delivery. Use synthetic inputs only; delivery remains a release blocker.

## Map

### Directory Structure
- Components: `components/` → page sections, plus `components/player/` (shared audio player)
- Services: `services/` → WordPress and Hook lab clients
- Types: `types.ts` → TypeScript interfaces & enums
- Constants: `constants.ts` → Section registry and studio statistics
- API: `server/index.ts` → Express routes, validation and request limits
- Entry: `App.tsx`, `index.tsx`, `index.html`

### Quick Find Commands
- Find a component: `rg -n "const \w+: React\.FC" components/`
- Find TypeScript interface: `rg -n "export (interface|type|enum)" types.ts`
- Find service function: `rg -n "export const (fetch|generate)" services/`
- Find constant arrays: `rg -n "export const (SECTIONS|STATS)" constants.ts`

## Architecture and data
- **Layers:** `App.tsx` composes sections. Services normalize WordPress responses. `components/player/PlayerProvider.tsx` owns shared playback. `components/AiOracle.tsx` calls `services/hookService.ts`; Express validates requests and delegates to `server/hookPrompt.ts` and `server/hookProviders.ts`.
- **Data shapes:** `types.ts` defines Track, Album, Service and Remote. WordPress payloads live in `services/wordpressService.ts`, HookRequest in `server/hookOptions.ts`. Keep booking validation in `components/Contact.tsx` aligned with `server/index.ts`.
- **Schema changes:** WordPress and ACF are external. Coordinate field changes with the CMS owner; no database migrations here.
- **Units and formats:** WordPress numeric IDs become strings. Playback uses seconds; `components/player/formatTime.ts` formats display times. No monetary fields.
- **UI design:** Follow `DESIGN.md`, `index.css` and `components/AGENTS.md`. The owner picked Option C from the [studio previews](docs/prototypes/studio/index.html). Explore unsettled screens via `prototype-ui`.
- **Example to copy:** `fetchServices` in `services/wordpressService.ts` → `components/useRemote.ts` in `App.tsx` → `components/Services.tsx` with retry via `components/LoadError.tsx`.

## Definition of Done
- Run `npm run verify` and check ticket acceptance criteria. For changed screens use `verify-live` at desktop and mobile widths, including keyboard and reduced motion.
- Code compiles with TypeScript
- App builds successfully (`npm run build`)
- No console errors in browser
- Dev server runs without errors

## Decisions
The owner reviews each push and merge. Architecture decisions go in `docs/decisions/`.

## Shipwright settings

- Shipwright version: 0.5.0 <!-- which version of the skills this file matches; upgrade-project.sh updates it -->
- Specs live in: `docs/specs/`
- Tickets live in: `docs/tickets/`
- Decisions live in: `docs/decisions/`
- Glossary: `docs/GLOSSARY.md`
- Handoffs and retros: `docs/handoffs/`, `docs/retros/`
- Main branch: `main`
- Sync style: rebase
- Autopilot: off
- Autopilot cap: off
- Parallel lanes: up to 3
- Commits on ticket branches: yes <!-- agents may commit the plan and each ticket locally; pushing still needs a yes. Or no: every commit waits for one -->
- Check command: `npm run verify`

## Shipwright workflow

Work moves through the Shipwright skills. Each skill ends with a `Next:` line naming the step after it.

- **Starting or resuming:** read the tickets' `Status` lines and the newest handoff note first.
- **New feature:** `sharpen`, `write-spec`, `prototype-ui` (screens), `design-solution` (data or several tickets), `cut-tickets`. The plan is committed before any ticket starts.
- **Small change** (a clear bug, or one or two files, and nothing about auth, permissions, money, personal data, stored data, a public interface or security settings): no spec or ticket. Test it where behavior could break, run the check command, read your own diff.
- **One ticket:** `build-ticket`, `review-change`, `ship-it`. **"Build the tickets":** `autopilot`.
- **Broken, cause unknown:** `debug-loop`.
- **The plan is wrong, or something is added mid-build:** change the spec and the remaining tickets (`write-spec`) before more code.
- **Found on the side:** save it as a ticket marked `proposed`.
- **Each ticket gets a fresh session.** After your context is summarized, reload the skill you were using and re-read the ticket.

## Autopilot

"Build the tickets" runs the `autopilot` skill, which merges each ticket's PR once it is green and holds the current rules and limits.
"Pause autopilot" stops it for one build; `Autopilot: off` in the settings turns it off for good.

## Lessons
Keep the dev proxy's cookie stripping when editing `vite.config.ts`: unrelated localhost cookies can trigger upstream HTTP 400 responses. (2026-12-27, scope: repo, review: 2027-06-27)
