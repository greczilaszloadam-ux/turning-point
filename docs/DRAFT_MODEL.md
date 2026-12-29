# Draft model

The draft room answers two questions the brief asks: which picks and bans repeat, and how a team's draft changes in games 3, 4 and 5 of a Fearless series. Every suggestion comes with its counts and a link to a game where it happened.

## What the model does

* **Next step.** For each open champion it estimates the chance that the team on the clock takes it. Eleven inputs: recent popularity (60-day and 12-day half-life), the team's own picks and bans, what the opponent picks, what gets banned against them, which roles are still open, and what each side banned earlier in the series. Four small linear models, one per draft phase ([src/draftModel.ts](../src/draftModel.ts)).
* **Win chance.** Recent form (Elo), side, first selection, champion strength pulled towards 50%, and how often the team plays its picks.
* **Fearless.** Champions picked earlier in the series, by either team, are never offered.

It uses no language model and makes no network calls. It runs in the browser in a few milliseconds.

## How we tested it

The weights were fitted on GRID games before 1 January 2026 and tested on 442 later games. Every prediction used only games played before that draft. We tried ideas on late-2025 games first, so the 2026 games stayed out of those choices. One earlier run on the 2026 games, before we added the recent-form and same-series inputs, scored 36% in the first three.

| Real next step was in the model's… | Model | Most popular champions |
|---|---|---|
| first guess | 18% | 10% |
| first three | **40%** | 23% |
| first five | 53% | 33% |
| first ten | 72% | 49% |

First-three rate by phase: first bans 48%, first picks 35%, second bans 35%, second picks 38%.
First-three rate for picks by game: G1 36%, G2 38%, G3 35%, G4 40% (180 picks), G5 30% (70 picks).

**Win chance:** right in 64% of 442 games (Brier score 0.228; always saying 50% scores 0.25). Team form alone reaches 63%, so the champions add little. The app says this next to the number. Where the model gives a side 65% or more, it was right in 71% of 163 games.

Reproduce it with `npm run scout && npm run draft:train`. Scores are written to [src/draftScores.json](../src/draftScores.json), which the app reads, so the page cannot show a different figure.

### Check it yourself, without GRID data

`npm run draft:check` tests the same committed weights on the public drafts in [data/public-drafts.json](../data/public-drafts.json). It needs no licensed data, account or key, and it fits nothing. The first 150 games only build the history. The other 491 drafts with the standard order are predicted one by one, each from the games before it.

| Real next step was in the model's… | Model | Most popular champions |
|---|---|---|
| first guess | 18% | 10% |
| first three | **40%** | 24% |
| first five | 54% | 33% |

Win chance was right in 68% of those 491 games, and simply picking the team with the better form in 66%. This is a second look, not a second independent test: many of these 2026 games are also in the GRID test set above.

## What it cannot tell you

* It learns what teams do, not what they should do.
* It does not know about scrims, injuries or roster changes until games show them.
* "What if we ban it?" compares past games. Teams ban what they fear, so a difference is a link, not a cause. The page shows 95% Wilson ranges and says when they overlap.

## Data in the hosted demo

The hosted draft room uses 643 real 2026 LCS and LEC drafts from [Leaguepedia](https://lol.fandom.com), licensed [CC BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/). They are in [data/public-drafts.json](../data/public-drafts.json), under that same licence, separate from the code licence. The other pages of the hosted demo stay fictional. GRID match data is never published. Only fitted weights and aggregate scores are.

Leaguepedia's broadcast links open slightly after the in-game clock starts. Compared with 29 starts we had already measured, the median delay was 25 seconds (17 to 37), so we move each link back by 25 seconds. [data/vods-wiki.json](../data/vods-wiki.json) uses the same links to open 327 more LCS and LEC games in the local app.

## Early jungle route

The feed gives player positions about every ten seconds but no kills of normal jungle camps. We draw where the jungler stood from 1:20 to 5:00 and read the first camp from 1:30 to 1:55 ([src/jungle.ts](../src/jungle.ts)). It shows the opening half and the first lane with a kill, not a camp-by-camp path. Ward placement is not in the feed, so we don't show it.
