#!/usr/bin/env node
// SWE-RPG (github.com/Xin-Zhou-smu/SWE-RPG-Bench, data/benchmark.jsonl) -> Leaklens task JSONL.
// problem_statement = each linked issue's title and body (the SWE-bench convention: the issue is the task text).
// --with-pr adds the pull request's title and body as hints_text (use it if your harness shows the agent the PR text).
// patch = the implementation patch (test_patch is left out, as in SWE-bench). No network.
//   node scripts/convert-swe-rpg.mjs benchmark.jsonl > swe-rpg.jsonl
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export function convertRow(r, { withPr = false } = {}) {
  const issues = Array.isArray(r.issues) ? r.issues : [];
  const problem = issues
    .map((i) => [i.issue_title, i.issue_body].filter((s) => typeof s === 'string' && s.trim()).join('\n\n'))
    .filter(Boolean)
    .join('\n\n');
  const out = { instance_id: r.instance_id, repo: r.repo, problem_statement: problem, patch: r.patch };
  if (withPr) out.hints_text = [r.PR_Title, r.PR_Body].filter((s) => typeof s === 'string' && s.trim()).join('\n\n');
  return out;
}

export function convert(text, opts) {
  return text.split('\n').filter((l) => l.trim()).map((l) => JSON.stringify(convertRow(JSON.parse(l), opts))).join('\n') + '\n';
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const file = args.find((a) => !a.startsWith('--'));
  if (!file) { console.error('usage: node scripts/convert-swe-rpg.mjs <benchmark.jsonl> [--with-pr] > tasks.jsonl'); process.exit(2); }
  process.stdout.write(convert(fs.readFileSync(file, 'utf8'), { withPr: args.includes('--with-pr') }));
}
