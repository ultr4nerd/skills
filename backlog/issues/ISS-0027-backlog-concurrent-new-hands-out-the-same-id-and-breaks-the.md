---
id: ISS-0027
title: "backlog: concurrent new hands out the same id and breaks the backlog"
kind: bug
status: done
priority: P1
area: backlog
parent:
depends_on: []
created: 2026-12-11
updated: 2026-12-11
due:
owner:
branch: iss-0027-backlog-process-lock
estimate:
tags: []
---

## Context
Found with a tear model test (tests/tear). nextId() reads the highest id and writes the file with no lock: two agents running 'backlog new' at the same time get the same id. Same title: one file overwrites the other and an issue is lost silently. Different titles: two files share an id and every later command fails with 'duplicate id' until fixed by hand. Manual repro: 20 rounds of two parallel 'new' created only 4 issues before the backlog locked up.

## Scope

## Acceptance criteria
- [x] new allocates the id and writes the file under a cross-process lock
- [x] a node:test spawns parallel 'new' processes and checks every id is unique and no issue is lost
- [x] a stale lock (crashed process) does not block the backlog forever

## Notes

## Log
- 2026-12-11 19:00 claude: started on iss-0027-backlog-process-lock; plan in progress/ISS-0027.md
- 2026-12-11 19:01 claude: lock: withLock() in backlog.mjs, <dir>/.lock created with wx and the pid; stale when the pid is dead or older than 120s; waits 30s (BACKLOG_LOCK_WAIT_MS). COMMANDS[].locked runs the command inside it; new is locked
- 2026-12-11 19:01 claude: tests: 'concurrent processes' suite in tests/backlog.test.mjs; parallel new fails on main (duplicate id ISS-0001) and passes with the lock, 6/6 repeated runs
- 2026-12-11 19:01 claude: verify passed: npm run verify
- 2026-12-11 19:01 claude: done: `backlog new` now runs under `<dir>/.lock` (`withLock` in backlog.mjs: exclusive create with the pid, a dead pid or a...

## Outcome
`backlog new` now runs under `<dir>/.lock` (`withLock` in backlog.mjs: exclusive create with the pid, a dead pid or an age over 120 s is stale and taken over, a live lock is waited for up to 30 s, `BACKLOG_LOCK_WAIT_MS`). Commands opt in with `locked` in COMMANDS; ISS-0028 extends it to claim and the other writers. Verified by the new `concurrent processes` suite: 8 parallel `new` (repeated titles included) give 8 files with unique ids; the same test fails on main with `duplicate id ISS-0001`. Found with the tear model in tests/tear (ISS-0028).
