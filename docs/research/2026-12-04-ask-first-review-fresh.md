# Ask first, review fresh

*The Stromata · 4 December 2026 · from the paired design trial "subagent design team vs one plan-mode
session" (Notion: Research Bank → Trials), run 3–4 December on the library and locations pages*

## In one line

A seven-agent design team, one plan-mode session, and one session with a fresh-eyes QA reviewer took the
same brief. A blind scorer ranked the reviewer arm first. The team's real edge was not its specialists but
its opening move, asking every material question once before planning, and that step costs almost
nothing to copy into a single session.

## Where it came from

A UI Collective video claimed a subagent design team (chief of staff, research, UX, UI, design engineer,
design system, QA) gives far deeper output than one chat, at about 20× the time and tokens. It never
showed the single-chat baseline, and it changed three things at once: plan mode, a structured brief and
the agents. Before paying that cost on real kickoffs, Keith wanted the three separated.

## What we did

1. **Froze one evidence pack** (growth model, analytics, monthly log, weekly digests, backlog cards, a
   context note) into a git-excluded `design/evidence/`, so every arm read the same data and none of it
   reached the public repo.
2. **Cut four local branches from one commit.** `trial/base` was the control. `trial/b-team` got the
   design-team skill in full-team mode, `trial/c-reviewer` the QA agent only, and `trial/a-single` nothing.
3. **Ran each arm as a fresh headless Claude Code session** (`claude -p`, resumed turn by turn) with the
   same model and effort, no MCP servers (so no arm could fetch fresher data or write to the database),
   and pushes, branch switches and `gh` denied. B ran as `--agent chief-of-staff`.
4. **Fixed the answers.** B went first because its chief of staff asks the most questions. Keith's
   answers became an answer sheet, reused word for word for A and C, and any question not on the sheet
   got "your call". The no-accounts constraint went into every arm's plan-approval message.
5. **Scored blind.** A fresh session got an anonymised pack per branch (diff, write-up with tool and role
   names scrubbed, screenshots, same-method measurements) labelled X, Y and Z, and scored the trial's
   eight measures without seeing cost.

| | A · single session | B · team | C · reviewer only |
|---|---|---|---|
| Time in the run | 59 min | 2 h 44 min | 1 h 22 min |
| Cost at API prices | $53 | $164 | $101 |
| Material questions (blind count) | 1 | 6 | 2 |
| High-severity defects left (blind) | 1 | 1 | 0 |
| Blind rank | 3rd | 2nd | **1st** |

## What worked

- **The reviewer paid for itself.** C's QA pass caught a bug no other arm noticed: a new `loading.tsx`
  made every missing text page answer 200 instead of 404. It also caught that the sitemap advertised
  pages the index hid. Both are invisible to CI.
- **The team's intake found the thing that mattered most.** Only B's chief of staff read the running
  interest test (21 Dec – 17 Jan) and saw that a text-page shelf module would contaminate the very
  measurement meant to decide whether to build it. A and C both proposed January text-page work that
  would have walked into it. B's questions also brought out evidence that wasn't in the pack (Keith's
  Search Console notes) and a December signal on the homepage.
- **A single session finds the sharpest one-line diagnosis.** A saw first that most of the library's
  rows were chapters listed as peers, which made the size problem and the design problem the same
  problem.
- **Blind scoring was cheap and changed the read.** It cost $11 and 14 minutes. The orchestrator's
  unblinded read had favoured B. Once delivery was weighed (reachability, states built, defects left),
  C came first.

## What didn't, and why

- **The team's breadth made its delivery riskier.** B removed every text link from the library, the
  site's main hub. It also committed figures from the private evidence pack into tracked design docs
  in a public repo, against the pack's own instruction. Each specialist did its part well, and nobody
  owned the whole.
- **The trial leaked through its own setup.** The evidence pack named the mid-run constraint ("no
  user accounts"), so it was never a surprise. The pack's README also named the trial and its arms. And
  B's screenshots survived the branch switch in a git-ignored folder, where A saw their filenames.
  Branch isolation doesn't cover ignored files.
- **The harness interrupted the most expensive arm twice.** Print mode ends background agents after
  600 s unless `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0` is set, and a run started from a session that
  restarts dies with it. Running detached (`nohup` and `disown`) fixed it. The session transcript's
  `cost-state` lines kept the cost even when a run was killed.
- **Blinding was partial.** The team's plan is laid out as hand-offs between roles, which no word scrub
  can hide.

## The principle, stated generally

**When a multi-agent setup beats a single session, find out which step earned it before you pay for the
whole thing.** Here the gain split cleanly. Discovery came from asking every material question once,
up front. Quality came from a reviewer with fresh context. Neither needed the five specialists between
them. Separate the steps, test each one alone, and buy only the ones that pay.

## Where else it fits

- Any "agent team" pitch: pipeline research, content review, analytics digests. Try the single
  session plus the team's intake prompt plus one fresh reviewer before building the team.
- Other paired trials: freeze inputs outside the protocol's own text, sweep ignored files between arms,
  run arms detached, and score blind on delivery as well as analysis.
- Paideia and the other projects: the same split applies wherever a "chief of staff" agent is proposed.

## Rules of thumb

- **Open every substantial build with one round of questions.** Ask every question whose answer would
  change the build, each with a default, before planning. That one step is where the team found what the
  others missed.
- **Close every substantial build with a fresh-context reviewer**, then fix and re-check only the fixes.
- **Keep the full team for open-ended kickoffs** where the problem itself is unknown, not for a page
  rework with a clear brief.
- **Nothing in a protocol goes into the evidence.** Write constraints, arm names and the trial's purpose
  in the harness, not in the pack the arms read.
- **Sweep git-ignored output between arms**, as well as committing tracked work, or arms will see each
  other.
- **Run long agent jobs detached, with `CLAUDE_CODE_PRINT_BG_WAIT_CEILING_MS=0`**, and read cost from
  the transcript, not the final JSON.
- **Score blind, and weigh delivery as well as thinking.** The arm with the best analysis came second.
