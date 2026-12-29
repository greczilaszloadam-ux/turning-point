# Junie guidelines for Turning Point

These rules apply to every Junie (and JetBrains Air) session in this repository.

## Data and licence
- GRID match data has a hackathon-only licence. Never commit raw GRID files, per-event extracts or anything under `out/`.
- Tests and the hosted demo use synthetic data (`demo/*.ndjson`, fictional champions) and the open-licence `data/public-drafts.json` only.
- Run `npm run guard` before every commit. It must pass.

## Safety
- Do not delete files or folders. Do not rewrite git history.
- Work only inside this repository.
- No paid services, API keys or new network dependencies without the maintainer's approval.

## Code
- TypeScript (Node + React/Vite). Analysis code in `src/`, the dashboard in `web/src/`.
- Detection and scouting logic must stay deterministic and unit-tested.
- Keep UI text plain English that a coach understands on first read.

## Checks
- `npm run typecheck`
- `npm test` (Vitest)
- `npx playwright test --trace off` (end-to-end, synthetic demo)
- Report which tests you added and that the suite passes.
