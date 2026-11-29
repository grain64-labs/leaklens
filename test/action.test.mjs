// The GitHub Action's script (scripts/gh-action.mjs), run as the runner runs it: inputs in INPUT_* variables,
// a job-summary file and an outputs file. No network, no model.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SCRIPT = path.join(ROOT, 'scripts/gh-action.mjs');
const FIXTURE = path.join(ROOT, 'fixtures/swe-bench-verified-10.jsonl');

function step(mode, inputs, dir) {
  const env = { PATH: process.env.PATH, HOME: os.tmpdir(), GITHUB_STEP_SUMMARY: path.join(dir, 'step-summary.md'), GITHUB_OUTPUT: path.join(dir, 'output.txt'), ...inputs };
  const r = spawnSync(process.execPath, [SCRIPT, mode], { cwd: dir, env, encoding: 'utf8' });
  const read = (f) => (fs.existsSync(path.join(dir, f)) ? fs.readFileSync(path.join(dir, f), 'utf8') : '');
  const outputs = Object.fromEntries(read('output.txt').split('\n').filter(Boolean).map((l) => l.split(/=(.*)/s).slice(0, 2)));
  return { code: r.status, stdout: r.stdout, summary: read('step-summary.md'), outputs };
}
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'leaklens-action-'));

test('run: the job summary carries the flag line, the outputs count Tier C, the files match fixtures/expected', () => {
  const dir = tmp();
  const r = step('run', { INPUT_TASKS: FIXTURE, INPUT_OUT: 'out', INPUT_FAIL_ON: 'none' }, dir);
  assert.equal(r.code, 0, r.stdout);
  assert.match(r.summary, /\*\*5 of 10 tasks \(50%\): gold-patch lines in the issue or discussion \(Tier C\)\./);
  assert.match(r.summary, /https:\/\/leaklens\.grain64\.com\/\?ref=gh-action/);
  assert.deepEqual(r.outputs, { checked: '10', 'tier-c': '5', results: path.join('out', 'results.jsonl'), summary: path.join('out', 'summary.md') });
  for (const f of ['results.jsonl', 'summary.md']) assert.equal(fs.readFileSync(path.join(dir, 'out', f), 'utf8'), fs.readFileSync(path.join(ROOT, 'fixtures/expected', f), 'utf8'), f);
  assert.equal(step('gate', { INPUT_OUT: 'out', INPUT_FAIL_ON: 'none' }, dir).code, 0);
});

test('gate: fail-on tierC fails on the 5 flagged tasks and names them', () => {
  const dir = tmp();
  assert.equal(step('run', { INPUT_TASKS: FIXTURE, INPUT_OUT: 'out', INPUT_FAIL_ON: 'tierC' }, dir).code, 0);
  const g = step('gate', { INPUT_OUT: 'out', INPUT_FAIL_ON: 'tierC' }, dir);
  assert.equal(g.code, 1);
  assert.match(g.stdout, /^::error title=Leaklens::fail-on: tierC\. 5 tasks repeat gold-patch lines.*astropy__astropy-14539/m);
});

test('gate: fail-on tierC passes when no task is Tier C', () => {
  const dir = tmp();
  const clean = fs.readFileSync(FIXTURE, 'utf8').split('\n').filter(Boolean).filter((l) => JSON.parse(l).instance_id === 'astropy__astropy-13236');
  fs.writeFileSync(path.join(dir, 'one.jsonl'), clean.join('\n') + '\n');
  assert.equal(step('run', { INPUT_TASKS: 'one.jsonl', INPUT_FAIL_ON: 'tierC' }, dir).code, 0);
  assert.equal(step('gate', { INPUT_FAIL_ON: 'tierC' }, dir).code, 0);
  assert.ok(fs.existsSync(path.join(dir, 'leaklens-out/results.jsonl')), 'out defaults to leaklens-out');
});

test('run: bad inputs stop with an error annotation and write no outputs', () => {
  const dir = tmp();
  const bad = step('run', { INPUT_TASKS: FIXTURE, INPUT_FAIL_ON: 'tierA' }, dir);
  assert.equal(bad.code, 2);
  assert.match(bad.stdout, /::error title=Leaklens::fail-on must be one of: none, tierC/);
  const missing = step('run', { INPUT_TASKS: 'nope.jsonl' }, dir);
  assert.equal(missing.code, 2);
  assert.match(missing.stdout, /nope\.jsonl not found/);
  assert.deepEqual(missing.outputs, {});
  fs.writeFileSync(path.join(dir, 'broken.jsonl'), '{"instance_id":"a__b-1"}\n');
  const none = step('run', { INPUT_TASKS: 'broken.jsonl', INPUT_OUT: 'o2' }, dir);
  assert.equal(none.code, 2, 'no valid row left: the CLI exits 2 and the step fails');
  assert.match(none.stdout, /::error title=Leaklens::leaklens check exited with 2/);
});

test('action.yml passes inputs through env, never inside the shell line', () => {
  const y = fs.readFileSync(path.join(ROOT, 'action.yml'), 'utf8');
  for (const line of y.split('\n').filter((l) => /^\s+run:/.test(l))) assert.doesNotMatch(line, /\$\{\{/, line);
  assert.match(y, /using: composite/);
  assert.match(y, /scripts\/gh-action\.mjs" run/);
  assert.match(y, /scripts\/gh-action\.mjs" gate/);
});

// QA BEN-863 findings. `todo` keeps the suite green until the Builder fixes them; remove `todo` with the fix.
test('every output the script writes is declared in action.yml (a consumer can read steps.x.outputs.summary)', () => {
  const y = fs.readFileSync(path.join(ROOT, 'action.yml'), 'utf8');
  const declared = new Set([...y.slice(y.indexOf('\noutputs:'), y.indexOf('\nruns:')).matchAll(/^ {2}([a-z-]+):\s*$/gm)].map((m) => m[1]));
  const dir = tmp();
  const r = step('run', { INPUT_TASKS: FIXTURE, INPUT_OUT: 'out' }, dir);
  for (const k of Object.keys(r.outputs)) assert.ok(declared.has(k), `output "${k}" is written but not declared in action.yml outputs`);
});

test('the README tells a user who runs the action twice in one workflow to set artifact-name', () => {
  const readme = fs.readFileSync(path.join(ROOT, 'README.md'), 'utf8');
  const block = readme.slice(readme.indexOf('### In your CI'));
  assert.match(block.slice(0, block.indexOf('\n### ', 5) > 0 ? block.indexOf('\n### ', 5) : undefined), /artifact-name/);
});

// v13 shipped `summary:` twice under outputs; GitHub's parser rejects a duplicate key, so the action would not load.
test('action.yml has no duplicate key in any mapping (GitHub rejects the whole file otherwise)', () => {
  const lines = fs.readFileSync(path.join(ROOT, 'action.yml'), 'utf8').split('\n');
  const stack = []; // [{indent, keys:Set}]
  for (const line of lines) {
    const m = line.match(/^( *)(- )?([A-Za-z0-9_-]+):(\s|$)/);
    if (!m) continue;
    const indent = m[1].length + (m[2] ? 2 : 0);
    while (stack.length && stack[stack.length - 1].indent > indent) stack.pop();
    if (m[2] && stack.length && stack[stack.length - 1].indent === indent) stack.pop(); // a new list item starts a new mapping
    if (!stack.length || stack[stack.length - 1].indent < indent) stack.push({ indent, keys: new Set() });
    const top = stack[stack.length - 1];
    assert.ok(!top.keys.has(m[3]), `duplicate key "${m[3]}" at: ${line.trim()}`);
    top.keys.add(m[3]);
  }
});

// R BEN-861 pass 1 item 2: the --judge command in a CI summary must paste on the user's laptop, in their own repository.
test('a 0-flag CI summary gives a clone-and-run command with the tasks path as given, never the runner path or bin/', () => {
  const dir = tmp();
  const clean = fs.readFileSync(FIXTURE, 'utf8').split('\n').filter(Boolean).filter((l) => JSON.parse(l).instance_id === 'astropy__astropy-13236');
  fs.mkdirSync(path.join(dir, 'data'));
  fs.writeFileSync(path.join(dir, 'data/one.jsonl'), clean.join('\n') + '\n');
  for (const tasks of ['data/one.jsonl', path.join(fs.realpathSync(dir), 'data/one.jsonl')]) {
    const r = step('run', { INPUT_TASKS: tasks, INPUT_OUT: 'o', INPUT_ACTION_REF: 'v16', GITHUB_ACTIONS: 'true' }, dir);
    assert.equal(r.code, 0, r.stdout);
    assert.match(r.summary, /0 here is not "clean"/);
    assert.match(r.summary, /^git clone --depth 1 --branch v16 https:\/\/github\.com\/grain64-labs\/leaklens /m);
    assert.match(r.summary, /^LEAKLENS_API_KEY="\$YOUR_KEY" node leaklens\/bin\/leaklens\.mjs check data\/one\.jsonl --out out --judge --model "\$MODEL"$/m);
    assert.doesNotMatch(r.summary, /node bin\/leaklens\.mjs/);
    assert.ok(!r.summary.includes(fs.realpathSync(dir)), 'no runner path in the summary');
    assert.match(r.summary, /Leaklens public table for this task: /, 'one task: "this task", not "these task"');
  }
  const sha = step('run', { INPUT_TASKS: 'data/one.jsonl', INPUT_OUT: 'o3', INPUT_ACTION_REF: 'af36aa8c'.padEnd(40, '0') }, dir);
  assert.match(sha.summary, /^git clone --depth 1 https:\/\/github\.com\/grain64-labs\/leaklens /m, 'a SHA ref clones the default branch');
});
