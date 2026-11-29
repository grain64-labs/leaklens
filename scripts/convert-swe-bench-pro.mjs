#!/usr/bin/env node
// SWE-bench Pro style JSONL (e.g. Hugging Face opencompass/SWEBench-Pro-Verified) -> Leaklens task JSONL.
// The agent is shown the problem statement, the requirements and the interface, so all three are checked:
// problem_statement = problem_statement, then "Requirements:" + requirements, then "Interface:" + interface (each when
// present). patch = the gold patch (test_patch is left out). No network.
//   node scripts/convert-swe-bench-pro.mjs swebench_pro_verified.jsonl > tasks.jsonl
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const has = (s) => typeof s === 'string' && s.trim();

export function convertRow(r) {
  const parts = [r.problem_statement];
  if (has(r.requirements)) parts.push(`Requirements:\n${r.requirements}`);
  if (has(r.interface)) parts.push(`Interface:\n${r.interface}`);
  return { instance_id: r.instance_id, repo: r.repo, problem_statement: parts.filter(has).join('\n\n'), patch: r.patch };
}

export const convert = (text) => text.split('\n').filter((l) => l.trim()).map((l) => JSON.stringify(convertRow(JSON.parse(l)))).join('\n') + '\n';

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node scripts/convert-swe-bench-pro.mjs <tasks.jsonl> > tasks.jsonl'); process.exit(2); }
  process.stdout.write(convert(fs.readFileSync(file, 'utf8')));
}
