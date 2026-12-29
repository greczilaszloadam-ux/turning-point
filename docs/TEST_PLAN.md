# Test plan

Goal: a coach or judge can use every view without a wrong result, a blank page or a dead end.
Data: synthetic matches and public Leaguepedia drafts only. No GRID data in tests, screenshots or the hosted demo.

## How to run

| Layer | Command | Runs in CI |
|---|---|---|
| Licence guard | `npm run guard -- --history` | yes |
| Types | `npm run typecheck` | yes |
| Unit and component | `npm test` | yes |
| Browser, accessibility, phone sizes | `npm run e2e` | no, run before each release |

Delete `dist-demo/` before the browser tests if you switched branches: old bundles stay there and the licence test reads every file in it.

## What we test

| Area | Risk | Cases | Where |
|---|---|---|---|
| Fearless draft room | High | 20-step order, picks locked for both teams, used and locked names, undo, reload, damaged saved draft | `draft-lab`, `draft-input`, `fearless`, `e2e/draft`, `e2e/quality` |
| Data loading | High | cut-off file, row without events, bad clock value, pauses, missing file | `load`, `edge-cases` |
| Turning point rules | High | window limits, ties, base race, negative video time | `detect`, `decisive`, `edge-cases` |
| Bad input | Medium | non-YouTube links, impossible times, unknown `?series=`, damaged browser storage | `vodStore`, `e2e/quality` |
| Accessibility | Medium | axe WCAG 2.2 A/AA on all five views, keyboard focus in dialogs and tour | `e2e/quality` |
| Phone view | Medium | 375 px and 320 px, no sideways page scroll | `e2e/quality` |
| Hosted demo | High | only allowed files, no GRID-fitted weights, all routes load | `e2e/static-demo` and the live check below |

## Live check after each deploy

1. The latest "Deploy synthetic judge demo" run is green and its commit is the head of `main`.
2. `npm run build:demo` on that commit gives the same `index-*.js` name as the live page.
3. Open all five views on the live page: no error box, no console error, no sideways scroll.
4. Draft room: ban "Vi", type "Vi" again. The page must refuse it.
5. Open one broadcast link by hand and check that it starts near the game start.

A release is ready when every layer above passes and no high-risk bug is open.

## Run of 29 December 2026

Commit `7b8caac`, live on GitHub Pages. The local build and the live page have the same bundle name (`index-BDBUmlH8.js`).

| # | Bug found | Severity | Status |
|---|---|---|---|
| 1 | Typing a used or locked champion silently took another one (Vi became Anivia or Sivir). Also seen live | High | Fixed |
| 2 | Typing only digits, spaces or symbols took the first champion in the list. Also seen live | High | Fixed |
| 3 | One damaged saved video row in the browser gave a blank page | High | Fixed |
| 4 | A damaged saved draft was restored with a team that is not playing | Medium | Fixed |
| 5 | Closing Film session, Replay or Compare lost the keyboard position | Medium | Fixed |
| 6 | Tab could leave the guided tour for the covered page behind it | Medium | Fixed |
| 7 | Grey labels were below the 4.5:1 contrast limit, and wide tables could not be scrolled by keyboard on a phone | Medium | Fixed |
| 8 | YouTube links without `https://` were refused | Low | Fixed |
| 9 | Unknown match links showed developer commands to demo visitors, and damaged feed files gave an error without file or line | Low | Fixed |

The public draft file also passed a rule check: 643 drafts, no champion used twice in a series, and picks match the listed roles. Two drafts have one missed ban, as recorded in the source.

### Known limits

- The draft room has no "missed ban" step, although 2 of 643 real drafts have one.
- A champion that is not in the loaded drafts cannot be typed in.
- Changing a team or pressing "New series" clears the board without asking.
- Not tested: real GRID files, YouTube playback and seeking, Safari, Firefox, and screen readers.
