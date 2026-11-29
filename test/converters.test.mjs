// The M11 report converters (scripts/convert-*.mjs, scripts/ids-only.mjs) on small fixtures shaped like each benchmark's
// published files, then through the rules check, so a converter that drops the task text or the patch fails here.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { convertRow as proRow } from '../scripts/convert-swe-bench-pro.mjs';
import { convertRow as rpgRow } from '../scripts/convert-swe-rpg.mjs';
import { convertDir as chainDir, cmpVersion } from '../scripts/convert-swe-chain.mjs';
import { convertDir as teleDir } from '../scripts/convert-teleswebench.mjs';
import { idsOnly } from '../scripts/ids-only.mjs';
import { overlap, isFlag as tierC } from '../src/rules.mjs';

const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'leaklens-conv-'));
const write = (root, rel, text) => { const f = path.join(root, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, text); };
const PATCH = '--- a/x.py\n+++ b/x.py\n@@ -1,1 +1,3 @@\n def f(v):\n+    value = value.strip()\n+    return int(value, 10)\n';

test('swe-bench-pro: problem statement, requirements and interface are all checked; test_patch is not', () => {
  const t = proRow({ instance_id: 'i1', repo: 'o/r', problem_statement: 'Bug.', requirements: 'Strip it: value = value.strip()', interface: 'Name: f', patch: PATCH, test_patch: 'T' });
  assert.equal(t.problem_statement, 'Bug.\n\nRequirements:\nStrip it: value = value.strip()\n\nInterface:\nName: f');
  assert.equal(t.patch, PATCH);
  assert.equal(proRow({ instance_id: 'i2', problem_statement: 'Only.', requirements: '', patch: PATCH }).problem_statement, 'Only.');
});

test('swe-rpg: every linked issue is the task text; --with-pr puts the PR text in hints_text', () => {
  const row = { instance_id: 'a__b-1', repo: 'a/b', PR_Title: 'Fix', PR_Body: 'Adds value = value.strip()', patch: PATCH, test_patch: 'T',
    issues: [{ issue_number: 1, issue_title: 'Crash', issue_body: 'It fails.' }, { issue_number: 2, issue_title: 'Also', issue_body: '' }] };
  const t = rpgRow(row);
  assert.deepEqual(t, { instance_id: 'a__b-1', repo: 'a/b', problem_statement: 'Crash\n\nIt fails.\n\nAlso', patch: PATCH });
  assert.equal(rpgRow(row, { withPr: true }).hints_text, 'Fix\n\nAdds value = value.strip()');
});

test('swe-chain: one task per step with a spec and a code diff, versions in numeric order, gaps reported', () => {
  const root = tmp();
  const c = 'metadata/pkg_1.9.0_to_1.10.0';
  write(root, `${c}/1.9.0/metadata/v1.9.0_changelog.md`, 'start');
  write(root, `${c}/1.10.0/synthetic/v1.10.0_specs.md`, '# Spec\nAdd:\n    value = value.strip()\n    return int(value, 10)\n');
  write(root, `${c}/1.10.0/differences/code_diff_v1.9.0_to_v1.10.0_py.diff`, PATCH);
  write(root, `${c}/1.10.0/differences/test_diff_v1.9.0_to_v1.10.0.diff`, 'tests');
  write(root, `${c}/1.11.0/synthetic/v1.11.0_specs.md`, 'spec only');
  const { tasks, skipped } = chainDir(root);
  assert.equal(tasks.length, 1);
  assert.deepEqual({ ...tasks[0], problem_statement: undefined }, { instance_id: 'pkg_1.9.0_to_1.10.0@1.10.0', repo: 'pkg', prev_ver: '1.9.0', next_ver: '1.10.0', text_label: 'specification', problem_statement: undefined, patch: PATCH });
  assert.deepEqual(skipped, [{ instance_id: 'pkg_1.9.0_to_1.10.0@1.11.0', reason: 'no code diff' }]);
  assert.ok(tierC(overlap(tasks[0].patch, tasks[0].problem_statement, '')));
  assert.deepEqual(['2.10.3', '2.9', '2.10.0'].sort(cmpVersion), ['2.9', '2.10.0', '2.10.3']);
});

test('teleswebench: question is the task text, the gold patch is the commit restricted to the ground-truth files', () => {
  const root = tmp();
  const q = (id, level, text) => ({ id: `${id}_${level}`, commit_id: `${id}full`, commit_sha_short: id, question: text, difficulty: level, ground_truth_diff_files: ['x.py'] });
  write(root, 'tele_swebench/dataset/bundled/easy.json', JSON.stringify([q('abc1234', 'easy', 'In x.py add value = value.strip() and return int(value, 10)')]));
  write(root, 'tele_swebench/dataset/bundled/medium.json', JSON.stringify([q('abc1234', 'medium', 'Make f accept padded input.')]));
  write(root, 'tele_swebench/dataset/bundled/hard.json', JSON.stringify([q('def5678', 'hard', 'Missing metadata.')]));
  write(root, 'tele_swebench/vendor/commit_metadata/abc1234.json', JSON.stringify({ code_changes: [
    { filename: 'x.py', patch: '@@ -1,1 +1,3 @@\n def f(v):\n+    value = value.strip()\n+    return int(value, 10)' },
    { filename: 'other.py', patch: '@@ -1 +1 @@\n-a\n+b' }] }));
  const { tasks, skipped } = teleDir(root);
  assert.deepEqual(tasks.map((t) => [t.instance_id, t.difficulty, t.repo, t.text_label]), [['abc1234_easy', 'easy', 'srsran/srsRAN_Project', 'question'], ['abc1234_medium', 'medium', 'srsran/srsRAN_Project', 'question']]);
  assert.equal(tasks[0].patch, 'diff --git a/x.py b/x.py\n--- a/x.py\n+++ b/x.py\n@@ -1,1 +1,3 @@\n def f(v):\n+    value = value.strip()\n+    return int(value, 10)\n');
  assert.ok(tierC(overlap(tasks[0].patch, tasks[0].problem_statement, '')));
  assert.ok(!tierC(overlap(tasks[1].patch, tasks[1].problem_statement, '')));
  assert.deepEqual(skipped, [{ instance_id: 'def5678_hard', reason: 'no commit metadata def5678' }]);
});

test('ids-only: no task text left, ids and counts kept', () => {
  const r = { instance_id: 'a__b-1', tier: 'C', state: 'flag', tier_c: { flag: true, matched_line_count: 2, patch_line_count: 2, matched_lines: ['x', 'y'] } };
  assert.deepEqual(idsOnly(r), { instance_id: 'a__b-1', tier: 'C', state: 'flag', tier_c: { flag: true, matched_line_count: 2, patch_line_count: 2, matched_lines: [], lines_removed: true } });
});
