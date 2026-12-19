# UX copy and accessibility spec (TD-98 parts 2–3)

Drafted by Gemini on 19 Dec, then checked by Claude. This file is the input for TD-88, TD-89, TD-90 and TD-91.

## Claude's corrections (apply these)
- **Dark-background contrast:** the values Gemini gave against #111827 were slightly too high. The real values are:
  Blue team 3.43, Red team 5.57, Gold swing 2.65, Objective 3.24, Teamfight 3.53, Ace 2.54, Throw 2.82, Inhibitor 2.24, Base push 2.34, Comeback 3.54.
  Below 3:1 a colour must not carry text on dark backgrounds; use it only for borders and icons, and put the label in #F9FAFB.
  Every white-background value is correct and at least 3:1. Red team (3.19) passes only for large text and icons.
- **Look-alike colours:** Blue team (#2563EB), Gold swing (#1D4ED8) and Inhibitor (#4338CA) are all blues. Red team (#D97706) and Teamfight (#B45309) are both oranges.
  Moment markers must therefore always show their icon, and team colour must be used only for the team side (chart area, team chips), never for moment markers.
- **"No data loaded" text:** use the real command from package.json (`npm run batch:c9`), and add `npm run demo` once TD-86 lands.
- **Film-session example label:** use synthetic names, e.g. "Blue Demo vs Red Demo G1", not "C9 vs LYON".

## Gemini's text (as delivered)

### a) 3-step first-launch tour
Controls: Skip · Next · Done
1. **Pick a game.** Choose any series and game from the picker to load its gold-difference chart and ranked moments.
2. **Click a moment.** Select a moment from the list or chart to jump straight to that exact second in the YouTube VOD.
3. **Tag it for review.** Add a tag and a short note to build your review sheet or queue it up in a film session.

### b) Keyboard help overlay
| Key | Description |
|---|---|
| J | Next moment |
| K | Previous moment |
| Space | Play or pause the VOD |
| T | Toggle or add a review tag |
| N | Focus the note box for this moment |
| E | Export the review sheet |
| P | Toggle film-session playlist mode |
| ? | Open or close this keyboard help overlay |

### c) "Why this moment?" panel
Labels: Rule fired · Threshold · Score · Players involved · Gold before / after · Win chance before / after
Templates:
- Gold swing: {team} swung the gold by {delta} within 60 seconds and held it for at least 30 seconds.
- Objective: {team} took {objective} with no answering objective from {enemy} within 45 seconds.
- Teamfight: {kills} kills happened in 20 seconds, shifting control of the map to {team}.
- Ace: {team} eliminated all five {enemy} players in one fight, leaving the map open.
- Throw: {team} gave back a lead of {peak_lead}+ gold, letting {enemy} take control of the game.
- Inhibitor: {team} destroyed {enemy}'s {lane} inhibitor, creating constant wave pressure.
- Base push: {team} broke into {enemy}'s base to threaten turrets, inhibitors, or the Nexus.
- Comeback: {team} took the gold lead back for good after trailing, turning the game in their favor.

### d) Empty and error states
- No data loaded: No match data loaded yet. Run `npm run batch:c9` to process GRID files, or open the synthetic demo dataset.
- No VOD for this game: No YouTube VOD is linked for this game. You can still review the timeline, moments, and event evidence.
- VOD offset unknown: Start offset isn't measured for this broadcast yet. The video will open from the start—scrub to the game clock manually.
- No moments found: No turning points matched the current rules for this game.
- Demo data banner: Synthetic demo data – not real matches

### e) Film-session controls
Buttons: Start session · Previous · Next · Replay clip · Skip clip · Exit session
Progress: Clip {current} of {total} · {game_label} · {clock} (e.g. "Clip 3 of 12 · Blue Demo vs Red Demo G1 · 24:15")

## Part 3 – Accessibility
### a) Palette and icons (lucide-react)
| Type | Hex | Icon | vs #ffffff | vs #111827 |
|---|---|---|---|---|
| Blue team | #2563EB | Shield | 5.17 | 3.43 |
| Red team | #D97706 | Flame | 3.19 | 5.57 |
| Gold swing | #1D4ED8 | TrendingUp | 6.70 | 2.65 |
| Objective | #0F766E | Target | 5.47 | 3.24 |
| Teamfight | #B45309 | Swords | 5.02 | 3.53 |
| Ace | #7E22CE | Crown | 6.98 | 2.54 |
| Throw | #BE123C | TrendingDown | 6.29 | 2.82 |
| Inhibitor | #4338CA | Hexagon | 7.90 | 2.24 |
| Base push | #475569 | Castle | 7.58 | 2.34 |
| Comeback | #15803D | RotateCcw | 5.02 | 3.54 |
(Contrast values recomputed by Claude.) On dark backgrounds, text labels are #F9FAFB; the hex colour is for badges, borders and icons.

### b) Font sizes (normal → larger text)
Page title 24 → 28 px · Section heading 18 → 22 · Body/notes 15 → 18 · Moment rows/labels 14 → 16 · Timestamps/badges 12 → 14

### c) Tablet (768–1024 px)
- Layout: YouTube player and gold chart full width on top; moment list and "Why this moment?"/review panel in a 2-column split below (tabs near 768 px portrait).
- Touch targets: every button, moment row, chart marker hit area, tag chip and film-session control is at least 44×44 px, with at least 8 px between controls.
- The film-session bar stays pinned to the bottom so Previous/Next never need scrolling.
