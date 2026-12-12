// Run: cd tests/tear && npm install && npx tear test backlog.tear.ts --runs 100 (needs Bun on PATH).
// Not part of npm run verify (decision 0006); the node:test "concurrent processes" suite is.
// Model test: several agents running the backlog CLI at the same time against one repo.
// Each action is a real `node backlog.mjs ...` process; a round starts them together.
import { assert, choice, expect, host, test, type Choice } from "@anomaly/tear/mbt";
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const CLI = path.resolve(import.meta.dir, "../../skills/backlog/scripts/backlog.mjs");
const OWNERS = ["a", "b", "c"] as const;

type Act = { op: "new"; title: string } | { op: "claim"; owner: string };
type Reply = { op: Act["op"]; code: number; id?: string; pick?: string };
interface Issue { file: string; id: string; status: string; owner: string }
interface Snap { issues: Issue[] }
interface State { created: number; claims: Record<string, string> } // id -> owner

function run(dir: string, args: string[]): Promise<{ code: number; out: string }> {
  return new Promise((resolve) => {
    const p = spawn("node", [CLI, ...args], {
      cwd: dir,
      env: { ...process.env, BACKLOG_NOW: "2026-12-11T10:00:00" },
    });
    let out = "";
    p.stdout.on("data", (d) => (out += d));
    p.on("close", (code) => resolve({ code: code ?? -1, out }));
  });
}

async function apply(dir: string, a: Act): Promise<Reply> {
  if (a.op === "new") {
    const r = await run(dir, ["new", a.title]);
    return { op: "new", code: r.code, id: /created (\S+)/.exec(r.out)?.[1] };
  }
  const r = await run(dir, ["next", "--claim", "--owner", a.owner, "--json"]);
  let j: { id?: string; pick?: string } = {};
  try { j = JSON.parse(r.out); } catch {}
  return { op: "claim", code: r.code, id: j.id, pick: j.pick };
}

function observe(dir: string): Snap {
  const issuesDir = path.join(dir, "backlog", "issues");
  if (!fs.existsSync(issuesDir)) return { issues: [] };
  const field = (t: string, k: string) => new RegExp(`^${k}:(.*)$`, "m").exec(t)?.[1]?.trim().replace(/^["']|["']$/g, "") ?? "";
  return {
    issues: fs.readdirSync(issuesDir).filter((f) => f.endsWith(".md")).sort().map((f) => {
      const t = fs.readFileSync(path.join(issuesDir, f), "utf8");
      return { file: f, id: field(t, "id"), status: field(t, "status"), owner: field(t, "owner") };
    }),
  };
}

const repo = host<string, Act, Reply, Snap>({
  open: () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "backlog-tear-"));
    fs.writeFileSync(path.join(dir, "backlog.json"), JSON.stringify({ areas: ["core"], verify: "node -e 0" }));
    return dir;
  },
  act: (dir, a) => apply(dir, a),
  round: (dir, actions) => Promise.all(actions.map((a) => apply(dir, a))),
  observe: (dir) => observe(dir),
  close: (dir) => fs.rmSync(dir, { recursive: true, force: true }),
});

export default test<Act, State, { repo: typeof repo }>({
  id: "backlog-concurrent-agents",
  maxSteps: 8,
  concurrency: 2,
  hosts: { repo },
  state: () => ({ created: 0, claims: {} }),
  choices(w): Choice<Act>[] {
    return [
      choice<Act>({ op: "new", title: `fix ${w.step}` }),
      choice<Act>({ op: "new", title: `add ${w.step}` }),
      ...OWNERS.map((owner) => choice<Act>({ op: "claim", owner })),
    ];
  },
  act(w, a) {
    w.hosts.repo.send(a);
  },
  reply(w, _sent, raw) {
    const r = raw as Reply;
    if (r.op === "new") {
      assert(r.code === 0 && !!r.id, "new-succeeds", `new exited ${r.code}`);
      w.state.created += 1;
    } else if (r.pick === "CLAIMED" && r.id) {
      const prev = w.state.claims[r.id];
      const owner = _sent.action.op === "claim" ? _sent.action.owner : "?";
      assert(!prev, "claimed-once", `${r.id} claimed by ${owner} but already claimed by ${prev}`);
      w.state.claims[r.id] = owner;
    }
  },
  check(w) {
    const issues = w.snapshots.repo.issues;
    const ids = issues.map((i) => i.id);
    expect(new Set(ids).size, "unique-ids").toEqual(ids.length);
    expect(issues.length, "issue-count").toEqual(w.state.created);
    for (const [id, owner] of Object.entries(w.state.claims)) {
      const owners = issues.filter((i) => i.id === id).map((i) => i.owner);
      assert(owners.every((o) => o === owner), "owner-matches-claim", `${id} owner on disk ${owners.join(",")} but claimed by ${owner}`);
    }
  },
});
