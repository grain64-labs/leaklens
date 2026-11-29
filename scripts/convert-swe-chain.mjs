#!/usr/bin/env node
// SWE-Chain (github.com/CUHK-ARISE/SWE-Chain) -> Leaklens task JSONL, one task per upgrade step.
// Reads a checkout of their repository: metadata/<chain>/<next>/synthetic/v<next>_specs.md is the upgrade spec the agent is
// given (byte for byte the `specs` column of the Hugging Face set mhlam/SWE-Chain), and
// metadata/<chain>/<next>/differences/code_diff_v<prev>_to_v<next>_py.diff is the source change between the two releases
// (the gold patch; test and other-file diffs are left out). A step without both files is reported on stderr and skipped.
// No network.
//   node scripts/convert-swe-chain.mjs <SWE-Chain checkout> > swe-chain.jsonl
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';

const DIFF = /^code_diff_v(.+)_to_v(.+)_py\.diff$/;

// Returns { tasks, skipped }; tasks are sorted by chain, then by the order of the steps on disk (version directories sorted
// the same way the chain's diffs name them: each step's diff names its previous version).
export function convertDir(root) {
  const meta = path.join(root, 'metadata');
  const tasks = [];
  const skipped = [];
  for (const chain of fs.readdirSync(meta).sort()) {
    const cdir = path.join(meta, chain);
    if (!fs.statSync(cdir).isDirectory()) continue;
    const pkg = chain.split('_')[0];
    for (const ver of fs.readdirSync(cdir).sort(cmpVersion)) {
      const vdir = path.join(cdir, ver);
      if (!fs.statSync(vdir).isDirectory()) continue;
      const spec = path.join(vdir, 'synthetic', `v${ver}_specs.md`);
      const ddir = path.join(vdir, 'differences');
      const diffName = fs.existsSync(ddir) ? fs.readdirSync(ddir).find((f) => DIFF.test(f) && f.match(DIFF)[2] === ver) : null;
      const hasSpec = fs.existsSync(spec);
      if (!hasSpec && !diffName) continue; // the chain's starting version: no step ends here
      const id = `${chain}@${ver}`;
      if (!hasSpec || !diffName) { skipped.push({ instance_id: id, reason: hasSpec ? 'no code diff' : 'no specs.md' }); continue; }
      const patch = fs.readFileSync(path.join(ddir, diffName), 'utf8');
      if (!patch.trim()) { skipped.push({ instance_id: id, reason: 'empty code diff' }); continue; }
      tasks.push({ instance_id: id, repo: pkg, prev_ver: diffName.match(DIFF)[1], next_ver: ver, text_label: 'specification', problem_statement: fs.readFileSync(spec, 'utf8'), patch });
    }
  }
  return { tasks, skipped };
}

// Version directory order: numeric parts compared as numbers (2.10.3 after 2.9.0), then the rest as text.
export function cmpVersion(a, b) {
  const pa = a.split(/[.\-]/), pb = b.split(/[.\-]/);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const x = pa[i] ?? '', y = pb[i] ?? '';
    const nx = /^\d+$/.test(x), ny = /^\d+$/.test(y);
    if (nx && ny && Number(x) !== Number(y)) return Number(x) - Number(y);
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const root = process.argv[2];
  if (!root) { console.error('usage: node scripts/convert-swe-chain.mjs <SWE-Chain checkout> > tasks.jsonl'); process.exit(2); }
  const { tasks, skipped } = convertDir(root);
  process.stdout.write(tasks.map((t) => JSON.stringify(t)).join('\n') + '\n');
  for (const s of skipped) console.error(`skipped ${s.instance_id}: ${s.reason}`);
  console.error(`${tasks.length} steps written, ${skipped.length} skipped`);
}
