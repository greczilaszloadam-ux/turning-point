# TD-99 edge cases: Claude's triage of Gemini's 20 cases (19 Dec)

Gemini wrote the list from the rule description alone, without seeing the code. Claude checked each of Gemini's top-5 against the code:
- #2 duplicate timestamps: **not a bug.** The loader stores at most one gold sample per 10 s of game clock.
- #7 false ace from short death timers: **possible, low impact.** The detector counts 5 unique victims in one fight window and does not track death timers. Note it as a limit in the docs; no fix needed.
- #1 pause time inside the 30 s hold: **not a bug.** Hold checks use game-clock seconds, and the game clock stops during a pause.
- #19 VOD drift after pauses: **already handled.** toVodSecond adds the wall-clock pause time from the pause/resume events.
- #20 median3 endpoints: **mitigated.** ignoreBeforeS = 120 skips the first 2 minutes; the last sample is the game end.
- **New real bug, from #18:** a negative VOD target (the game started before the recording) is passed straight to `seekTo`. Fix: clamp to 0 and show the offset warning. This is for Codex, in web/src/model.ts momentOffset.
- Found by Claude while training the model: a bogus game-clock value at game end (e.g. 752,154 s) inflated game durations. **Fixed** in src/load.ts on 19 Dec, with a test.

To turn into vitest cases, these go to Codex: #3 (gold gap over 60 s), #5 (teamfight at exactly 20 s), #9 (objective trade in the same second), #13 (exact 0 gold at the end), #14 (behind-win with base race), #15 (window boundaries), #16 (3 inhibitors over 70 s), #17 (score ties), #18 (negative VOD offset).

## Gemini's list (summary)
1 pause in hold window · 2 duplicate samples · 3 gold gap >60 s · 4 oscillating throw · 5 teamfight at 20 s boundary · 6 extended 6-kill fight · 7 ace vs death timers · 8 grubs across 60 s · 9 same-second objective trade · 10 side swap between games · 11 remake · 12 62-min game · 13 exact 0 tie at end · 14 behind-win base race · 15 decisive window boundaries · 16 three inhibitors · 17 top-10 score ties · 18 negative VOD offset · 19 VOD drift after pauses · 20 median3 endpoints
