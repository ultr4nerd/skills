---
id: ISS-0028
title: "backlog: concurrent next --claim gives the same issue to two agents"
kind: bug
status: done
priority: P1
area: backlog
parent:
depends_on: [ISS-0027]
created: 2026-12-11
updated: 2026-12-11
due:
owner:
branch: iss-0027-backlog-process-lock
estimate:
tags: []
---

## Context
Found with the same tear model. cmdNext picks the next issue and startIssue writes it with no lock: two agents claiming at once both get CLAIMED for the same issue (16/20 manual runs) and the last writer wins the owner field, so one agent works on an issue it does not own. Breaks crew parallel implementers.

## Scope

## Acceptance criteria
- [x] next --claim and start pick and write under the same lock as new, re-reading the issues inside it
- [x] a node:test spawns parallel claims by different owners and checks each issue is claimed once and the owner on disk matches the CLAIMED reply
- [x] tear model in tests/tear passes with concurrency on and no knownBug mask

## Notes

## Log
- 2026-12-11 19:01 claude: started on iss-0027-backlog-process-lock; plan in progress/ISS-0028.md
- 2026-12-11 19:03 claude: decision: docs/decisions/0006-tear-model-tests-are-an-optional-check-in-tests-tear-verify-stays-zero-dependency.md
- 2026-12-11 19:03 claude: learning: docs/learnings/0006-every-backlog-command-that-reads-the-issues-and-then-writes-them-runs-under-the-cross-process-lock.md
- 2026-12-11 19:03 claude: all writers locked; done writes inside withLock after verify; tests fail on ISS-0027 commit and pass now; parallel log also lost lines (fixed by the same lock); tear model 100/100 without mask
- 2026-12-11 19:04 claude: verify passed: npm run verify
- 2026-12-11 19:04 claude: done: Every backlog command that writes now runs under the ISS-0027 lock (`next` only with `--claim`, `check` only with `--...

## Outcome
Every backlog command that writes now runs under the ISS-0027 lock (`next` only with `--claim`, `check` only with `--fix`); `done` runs verify outside it and re-reads the issue inside it before closing. Verified: new node:test cases (5 rounds of 3 owners claiming one issue: exactly one CLAIMED and it matches the owner on disk; 6 parallel `log` calls keep every line) fail on the ISS-0027 commit and pass now, 5/5 repeated runs; a guard test fails when a command is neither locked nor listed read-only. The tear model in tests/tear passes 100/100 runs with concurrency 2 and no knownBug mask. Also found: parallel `log` lost lines (same root cause, fixed here). Decision 0006 (tear is an optional check outside verify), learning 0006 (read-then-write commands run under the lock).
