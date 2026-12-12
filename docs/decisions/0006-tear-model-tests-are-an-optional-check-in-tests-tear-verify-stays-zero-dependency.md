---
title: tear model tests are an optional check in tests/tear; verify stays zero-dependency
description: tear model tests live in tests/tear with their own package.json, run on demand; verify keeps node:test and covers every race they find
read_when: Adding a test that needs an npm package, Bun or another runtime, or hunting concurrency bugs in a skill's CLI
id: decisions-0006
status: current
updated: 2026-12-11
tags: [iss-0028, backlog]
---

# tear model tests are an optional check in tests/tear; verify stays zero-dependency

## Decision

Model tests written with [tear](https://github.com/anomalyco/tear) live in `tests/tear/`, with their
own `package.json` (pinned `@anomaly/tear`) and are run on demand: `cd tests/tear && npm install &&
npx tear test`. `npm run verify` does not run them. Every bug a tear model finds gets a `node:test`
regression in `tests/<skill>.test.mjs`, which verify does run.

## Why

- tear found two real races in `backlog` (parallel `new` reusing ids, parallel `next --claim` giving
  one issue to two agents) within one run of a 100-line model, after 159 green tests: it explores
  interleavings that hand-written tests do not.
- The repo has no npm dependencies and CI runs plain Node 20/22 (decision 0001 is about `skills/`,
  but the same reasons hold for verify): tear needs an npm install and Bun on PATH for model tests,
  and it is at 0.3.x.
- The races here are between real `node` processes, which tear does not schedule, so its replay
  tokens are best-effort for these models; a plain spawn-in-parallel test reproduces them as well.
- Rejected: adding `@anomaly/tear` to the root `package.json` and verify (dependency and Bun in CI
  for every contributor); not keeping the model (it is the cheapest way to look for the next race).

## Consequences

- `tests/tear/` is not shipped (tests are outside `skills/`) and is ignored by `npm test`.
- When a CLI grows a new read-then-write path, extend the model and run it before closing the issue.
- Revisit when tear reaches 1.0 or when a race shows up that only the model can reproduce.
