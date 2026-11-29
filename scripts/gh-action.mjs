#!/usr/bin/env node
// The GitHub Action's two steps (action.yml). No network, no model, no secrets: it runs bin/leaklens.mjs check.
//   run:  check the tasks file, append summary.md to the job summary, write the step outputs.
//   gate: fail the job when fail-on is tierC and at least one task is Tier C.
// Inputs come from the environment (INPUT_TASKS, INPUT_OUT, INPUT_FAIL_ON), never from the shell line.
import fs from 'node:fs';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const VERSION = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version;
const SUMMARY_CAP = 900 * 1024; // GitHub refuses a step summary over 1 MiB
const FAIL_ON = ['none', 'tierC'];

const env = process.env;
const tasks = (env.INPUT_TASKS || '').trim();
const out = (env.INPUT_OUT || '').trim() || 'leaklens-out';
const failOn = (env.INPUT_FAIL_ON || '').trim() || 'none';

const error = (msg) => { process.stdout.write(`::error title=Leaklens::${msg.replace(/%/g, '%25').replace(/\r?\n/g, '%0A')}\n`); };
const output = (k, v) => { if (env.GITHUB_OUTPUT) fs.appendFileSync(env.GITHUB_OUTPUT, `${k}=${v}\n`); };
const rows = () => fs.readFileSync(path.join(out, 'results.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

function run() {
  const [maj, min] = process.versions.node.split('.').map(Number);
  if (maj < 18 || (maj === 18 && min < 17)) { error(`Node ${process.versions.node} on this runner; Leaklens needs 18.17 or later. Add actions/setup-node before this step.`); return 2; }
  if (!FAIL_ON.includes(failOn)) { error(`fail-on must be one of: ${FAIL_ON.join(', ')} (got "${failOn}")`); return 2; }
  if (!tasks) { error('the tasks input is empty: give the path of your benchmark file (JSONL, one task per line)'); return 2; }
  if (!fs.existsSync(tasks)) { error(`tasks: ${tasks} not found (paths are relative to the repository root after actions/checkout)`); return 2; }
  // BEN-877: the summary's --judge command is for the user's laptop: the tasks path as given (relative to the repo root,
  // never the runner's absolute path) and the engine cloned at the action's own tag.
  const rel = path.isAbsolute(tasks) ? path.relative(process.cwd(), tasks) : tasks;
  const ciTasks = rel && !rel.startsWith('..') && !path.isAbsolute(rel) ? rel : path.basename(tasks);
  const want = (env.INPUT_ACTION_REF || '').trim(); // a tag or branch; a commit SHA cannot be cloned with --branch
  const ref = /^[\w.\-/]+$/.test(want) && !/^[0-9a-f]{40}$/.test(want) ? want : '';
  const r = spawnSync(process.execPath, [path.join(ROOT, 'bin/leaklens.mjs'), 'check', tasks, '--out', out], { stdio: 'inherit', env: { ...env, LEAKLENS_CI_TASKS: ciTasks, LEAKLENS_CI_REF: ref } });
  if (r.status !== 0) { error(`leaklens check exited with ${r.status} (see the log above)`); return r.status || 1; }
  let md = fs.readFileSync(path.join(out, 'summary.md'), 'utf8');
  if (Buffer.byteLength(md) > SUMMARY_CAP) md = md.slice(0, SUMMARY_CAP).replace(/\n[^\n]*$/, '') + '\n\n…cut to fit the job summary; the full summary.md and results.jsonl are in the leaklens artifact.\n';
  const all = rows(), tierC = all.filter((x) => x.tier === 'C').length;
  const footer = `\n---\nLeaklens GitHub Action, engine ${VERSION}. Rules only: no network, no model. Every SWE-bench Verified and Lite task, checked the same way: https://leaklens.grain64.com/?ref=gh-action\n`;
  if (env.GITHUB_STEP_SUMMARY) fs.appendFileSync(env.GITHUB_STEP_SUMMARY, md + footer);
  output('checked', all.length);
  output('tier-c', tierC);
  output('results', path.join(out, 'results.jsonl'));
  output('summary', path.join(out, 'summary.md'));
  return 0;
}

function gate() {
  if (failOn !== 'tierC') return 0;
  if (!fs.existsSync(path.join(out, 'results.jsonl'))) { error(`no ${path.join(out, 'results.jsonl')}: the check step did not finish`); return 1; }
  const flagged = rows().filter((x) => x.tier === 'C');
  if (!flagged.length) return 0;
  const ids = flagged.slice(0, 20).map((x) => x.instance_id).join(', ') + (flagged.length > 20 ? `, and ${flagged.length - 20} more` : '');
  error(`fail-on: tierC. ${flagged.length} task${flagged.length === 1 ? '' : 's'} repeat gold-patch lines in the issue or discussion: ${ids}. The job summary lists each with its evidence.`);
  return 1;
}

const mode = process.argv[2];
if (mode === 'run') process.exitCode = run();
else if (mode === 'gate') process.exitCode = gate();
else { process.stderr.write('usage: gh-action.mjs run|gate\n'); process.exitCode = 2; }
