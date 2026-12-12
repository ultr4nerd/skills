---
id: ISS-0028
title: "backlog: concurrent next --claim gives the same issue to two agents"
kind: bug
status: todo
priority: P1
area: backlog
parent:
depends_on: [ISS-0027]
created: 2026-12-11
updated: 2026-12-11
due:
owner:
branch:
estimate:
tags: []
---

## Context
Found with the same tear model. cmdNext picks the next issue and startIssue writes it with no lock: two agents claiming at once both get CLAIMED for the same issue (16/20 manual runs) and the last writer wins the owner field, so one agent works on an issue it does not own. Breaks crew parallel implementers.

## Scope

## Acceptance criteria
- [ ] next --claim and start pick and write under the same lock as new, re-reading the issues inside it
- [ ] a node:test spawns parallel claims by different owners and checks each issue is claimed once and the owner on disk matches the CLAIMED reply
- [ ] tear model in tests/tear passes with concurrency on and no knownBug mask

## Notes

## Log

## Outcome
<!-- filled by `backlog done`: what shipped, how it was verified, learnings, follow-ups -->
