---
title: Every backlog command that reads the issues and then writes them runs under the cross-process lock
description: Agents run the CLI in parallel; a read-then-write outside withLock loses ids, claims or log lines
read_when: Adding or changing a backlog command that writes issues, INDEX.md, progress files or docs
id: learnings-0006
status: current
updated: 2026-12-11
tags: [iss-0028, backlog]
---

# Every backlog command that reads the issues and then writes them runs under the cross-process lock

## What happened

The backlog CLI read the issues, decided, and wrote files with no coordination between processes.
`crew` and several terminals run it in parallel, and a tear model (ISS-0028) showed: two `new`
calls got the same id (the second file overwrote the first, or two files shared an id and every
later command failed with "duplicate id"); two `next --claim` both printed CLAIMED for one issue
and the last writer won the owner; parallel `log` calls dropped lines. 159 sequential tests had
been green the whole time.

## Lesson

Any command that loads the issues and then writes issues, INDEX.md, progress files or docs runs
inside `withLock` (`locked:` in COMMANDS), and reloads what it needs inside the lock. Long work
that does not write (`done` running verify) stays outside the lock and re-reads before writing.

## Apply when

Adding a backlog command, or making a read-only command write something.

## Enforcement

`tests/backlog.test.mjs`, suite "concurrent processes": the test "every command is either locked or
known to be read-only" fails when a command in COMMANDS has no `locked:` and is not in its
READ_ONLY list; the parallel `new`, `next --claim` and `log` tests fail without the lock. The tear
model in `tests/tear/` (decision 0006) is the on-demand search for the next race.
