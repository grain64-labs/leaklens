#!/usr/bin/env node
// TeleSWEBench (github.com/prnshv/TeleSWEBench) -> Leaklens task JSONL, one task per question (easy, medium, hard).
// Reads a checkout of their repository: tele_swebench/dataset/bundled/{easy,medium,hard}.json gives each task's question
// (the text the agent is given) and its srsRAN_Project commit; tele_swebench/vendor/commit_metadata/<short sha>.json gives
// that commit's per-file patches. The gold patch is the commit's change to the task's ground_truth_diff_files (their ground
// truth, test files included), written as a unified diff. A task whose commit metadata is missing is reported on stderr and
// skipped. No network.
//   node scripts/convert-teleswebench.mjs <TeleSWEBench checkout> > teleswebench.jsonl
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

export const LEVELS = ['easy', 'medium', 'hard'];

export function goldPatch(meta, files) {
  const want = Array.isArray(files) && files.length ? new Set(files) : null;
  return (meta.code_changes || [])
    .filter((c) => typeof c.patch === 'string' && c.patch && (!want || want.has(c.filename)))
    .map((c) => `diff --git a/${c.filename} b/${c.filename}\n--- a/${c.filename}\n+++ b/${c.filename}\n${c.patch.endsWith('\n') ? c.patch : c.patch + '\n'}`)
    .join('');
}

export function convertDir(root) {
  const base = path.join(root, 'tele_swebench');
  const tasks = [];
  const skipped = [];
  for (const level of LEVELS) {
    const rows = JSON.parse(fs.readFileSync(path.join(base, 'dataset', 'bundled', `${level}.json`), 'utf8'));
    for (const r of rows) {
      const mf = path.join(base, 'vendor', 'commit_metadata', `${r.commit_sha_short}.json`);
      if (!fs.existsSync(mf)) { skipped.push({ instance_id: r.id, reason: `no commit metadata ${r.commit_sha_short}` }); continue; }
      const patch = goldPatch(JSON.parse(fs.readFileSync(mf, 'utf8')), r.ground_truth_diff_files);
      if (!patch) { skipped.push({ instance_id: r.id, reason: 'no patch for the ground-truth files' }); continue; }
      tasks.push({ instance_id: r.id, repo: 'srsran/srsRAN_Project', difficulty: level, commit_id: r.commit_id, text_label: 'question', problem_statement: r.question, patch });
    }
  }
  return { tasks, skipped };
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.argv[2];
  if (!root) { console.error('usage: node scripts/convert-teleswebench.mjs <TeleSWEBench checkout> > tasks.jsonl'); process.exit(2); }
  const { tasks, skipped } = convertDir(root);
  process.stdout.write(tasks.map((t) => JSON.stringify(t)).join('\n') + '\n');
  for (const s of skipped) console.error(`skipped ${s.instance_id}: ${s.reason}`);
  console.error(`${tasks.length} tasks written, ${skipped.length} skipped`);
}
