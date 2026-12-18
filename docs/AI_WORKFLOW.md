# How the team used Claude, ChatGPT/Codex and Gemini

The owner selected the coaching use case and set the order of work. Jira project TD carried the briefs, constraints, review findings and test results. Claude worked on the prototype and reviewed the dashboard and batch results. ChatGPT/Codex implemented the local TypeScript pipeline, CLI, React dashboard and tests. Codex recorded results on the relevant issue and sent a short completion message to the Hackathon project chat in Claude Desktop.

## Two examples of the handoff

1. **From event feeds to video.** Claude supplied working logic for selecting the current game and reading team net worth. Codex integrated it into the streaming loader and built the detector (TD-71 and TD-72). The owner narrowed the broadcast list to three series. Claude supplied game-start anchors on TD-73. Codex connected the twelve metadata rows to the sync spike and dashboard (TD-74 and TD-75). The player supports manual correction when the broadcast clock drifts.
2. **From review to a regression test.** The TD-76 batch showed 847 gold swings and zero inhibitors among 1,408 ranked moments across 142 games. Claude flagged isolated gold spikes and the missing inhibitors on TD-78. Codex checked the feed vocabulary, mapped fortifier completions, added a three-sample median and a persistence check, and tested both a transient spike and a sustained gain. The TD-78 rerun on the same games yielded 285 swings and 229 inhibitors among 1,419 ranked moments. These counts describe the detector output. They do not measure coaching accuracy.

## Status lines and the night shift

Every agent ended its replies with a fixed status line, so a glance at the screen was enough to see who was done or stuck: Codex wrote `[Codex] ...` into the project chat, Gemini ended each answer with `[Gemini] KÉSZ` (done), `[Gemini] ELAKADTAM: <reason>` (stuck) or `[Gemini] DOLGOZOM` (working). When Codex hit its usage limit late on 18 December, the work did not stop. Gemini took over the writing tasks (video script, Devpost text, judge instructions) and Claude implemented the first-decisive-moment rule (TD-83) and the licence guard (TD-84) directly, with tests, for Codex to verify and finish after its quota reset.

## What went wrong and what we would change

- **Usage limits.** Codex ran out of quota mid-sprint. A second agent for non-code work kept momentum, but the queue should have been ordered so that code-heavy tickets finish before the evening.
- **Manual nudging.** Watching an agent on screen and nudging it when it stalled worked for a short sprint, but it does not scale. Tighter ticket scopes and automated gates (`npm test`, `npm run guard`) catch more than a human-style glance.
- **Consequences posing as causes.** The first Patterns view highlighted base pushes in losses. Review caught that these follow from a lost game rather than explain it, which led to the first-decisive-moment rule.

## Boundaries

The owner controls publication and submission. GRID files and generated event-level outputs stay local. The dashboard calculates scores and descriptions with deterministic rules. The AI tools were used during development and review. Running the analysis requires no AI service.
