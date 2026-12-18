# JetBrains usage log

Record completed work and dated evidence here for the Devpost submission. Keep screenshots limited to source code, synthetic tests and aggregate results.

## 2026-12-18 · Opened the project in WebStorm 2026.3.2

The Windows launcher encountered a lock from the running instance. We used **Open** in that instance, selected only the `turning-point` folder and inspected the project tree and rendered README. The run selector displayed **Batch Cloud9 Kia**. We left parent-folder trust and Microsoft Defender exclusions unchecked.

The shared [run configurations](../.run/) point to npm scripts in [package.json](../package.json).

| WebStorm configuration | npm script | Purpose |
| --- | --- | --- |
| Tests (vitest) | `test` | Run the synthetic test suite |
| Typecheck | `typecheck` | Check TypeScript without emitting output |
| Dashboard (vite dev) | `dev` | Start the local dashboard |
| Batch Cloud9 Kia | `batch:c9` | Generate local timelines and aggregate counts |

## 2026-12-18 · Test evidence

Claude selected **Tests (vitest)** in WebStorm and ran it at 21:47:55 local time. The Run panel showed Vitest 2.1.9 passing 15 tests across five files in 1.39 seconds. The process exited with code 0. Codex verified the panel and saved two views of this same run with Windows CopyFromScreen. These counts describe the suite at TD-82.

![Project tree, README and successful exit](img/webstorm-project-20261218-215227015.png)

![WebStorm Run panel showing the five test files and fifteen passing tests](img/webstorm-tests-20261218-215145607.png)

No Junie use was recorded.
