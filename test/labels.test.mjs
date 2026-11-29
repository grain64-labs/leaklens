// BEN-882 (Critic R BEN-869 pass 1, item 3): a converter can name the task text ("question", "specification") and give the
// dataset's difficulty. The CLI then says "appear in the question", and summary.md lists the hardest flags first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { textLabel } from '../src/input.mjs';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const PATCH = 'diff --git a/x.py b/x.py\n--- a/x.py\n+++ b/x.py\n@@ -1,1 +1,3 @@\n def f(v):\n+    value = value.strip()\n+    return int(value, 10)\n';
const TEXT = 'In x.py add value = value.strip() and return int(value, 10)';
const task = (id, extra) => JSON.stringify({ instance_id: id, repo: 'o/r', problem_statement: TEXT, patch: PATCH, ...extra });

function check(lines) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'leaklens-label-'));
  fs.writeFileSync(path.join(dir, 'tasks.jsonl'), lines.join('\n') + '\n');
  execFileSync(process.execPath, [path.join(ROOT, 'bin/leaklens.mjs'), 'check', path.join(dir, 'tasks.jsonl'), '--out', path.join(dir, 'out')], { env: { PATH: process.env.PATH, HOME: os.tmpdir() } });
  const rows = fs.readFileSync(path.join(dir, 'out/results.jsonl'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  return { rows, md: fs.readFileSync(path.join(dir, 'out/summary.md'), 'utf8') };
}

test('text_label names the task text in the verdict and the summary; difficulty sorts hardest first', () => {
  const { rows, md } = check([task('a_easy', { text_label: 'question', difficulty: 'easy' }), task('b_easy', { text_label: 'question', difficulty: 'easy' }), task('c_medium', { text_label: 'Question', difficulty: 'medium' })]);
  assert.deepEqual(rows.map((r) => r.instance_id), ['a_easy', 'b_easy', 'c_medium']); // results.jsonl keeps input order
  for (const r of rows) assert.equal(r.verdict, '2 of 2 added patch lines appear in the question.');
  assert.deepEqual(rows.map((r) => [r.text_label, r.difficulty]), [['question', 'easy'], ['question', 'easy'], ['question', 'medium']]);
  assert.match(md, /\*\*3 of 3 tasks \(100%\): gold-patch lines in the question \(Tier C\)/);
  assert.match(md, /\| Tier C: gold-patch lines appear in the question \| 3 \|/);
  assert.match(md, /Hardest first, by the dataset's difficulty: medium 1, easy 2\./);
  const order = [...md.matchAll(/^\| (\w+_\w+) \| (\w+) \| C \|/gm)].map((m) => m[1] + ':' + m[2]);
  assert.deepEqual(order, ['c_medium:medium', 'a_easy:easy', 'b_easy:easy']);
  assert.doesNotMatch(md, /issue or discussion/);
});

test('without a label the wording stays "issue or discussion"; mixed labels fall back in the summary', () => {
  const { rows, md } = check([task('x__y-1', {}), task('x__y-2', { text_label: 'specification' })]);
  assert.equal(rows[0].verdict, '2 of 2 added patch lines appear in the issue or discussion.');
  assert.equal(rows[1].verdict, '2 of 2 added patch lines appear in the specification.');
  assert.equal(rows[0].text_label, undefined);
  assert.match(md, /gold-patch lines in the issue or discussion \(Tier C\)/);
  assert.doesNotMatch(md, /Difficulty|Hardest first/);
});

test('textLabel accepts a short noun phrase only', () => {
  assert.equal(textLabel(' Task Text '), 'task text');
  assert.equal(textLabel('spec-sheet'), 'spec-sheet');
  for (const bad of ['', 'a'.repeat(41), '<b>x</b>', 'x.y', 3, null]) assert.equal(textLabel(bad), null, String(bad));
});

// BEN-885 (QA of BEN-884): difficulty is data, so a pipe or newline in it cannot break the table or forge a row.
test('a pipe and a newline in difficulty keep the task table at 5 columns with no extra row', () => {
  const { rows, md } = check([task('a_x', { difficulty: 'x | y\n| injected | row | C | flag | fake' })]);
  assert.equal(rows[0].difficulty.includes('\n'), false);
  const table = md.split('\n').filter((l) => l.startsWith('| ') && /Difficulty|a_x|injected/.test(l));
  assert.equal(table.length, 2, table.join('\n')); // header + the one task row
  for (const l of table) assert.equal(l.replace(/\\\|/g, '').split('|').length - 2, 5, l);
  assert.doesNotMatch(md, /^\| injected/m);
  const hardest = md.split('\n').filter((l) => l.startsWith('Hardest first'));
  assert.equal(hardest.length, 1);
  assert.doesNotMatch(md, /^[^|\n]*[^\\]\| injected/m);
});

test('difficulty is case-insensitive: Hard and hard are one tier, ahead of easy', () => {
  const { rows, md } = check([task('a_one', { difficulty: 'easy' }), task('b_two', { difficulty: 'Hard' }), task('c_three', { difficulty: 'hard' })]);
  assert.deepEqual(rows.map((r) => r.difficulty), ['easy', 'hard', 'hard']);
  assert.match(md, /Hardest first, by the dataset's difficulty: hard 2, easy 1\./);
  const order = [...md.matchAll(/^\| (\w+_\w+) \| (\w+) \| C \|/gm)].map((m) => m[1]);
  assert.deepEqual(order, ['b_two', 'c_three', 'a_one']);
});
