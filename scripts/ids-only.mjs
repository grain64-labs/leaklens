#!/usr/bin/env node
// For a benchmark whose licence does not grant redistribution: rewrite a results.jsonl in place without any text taken from
// the tasks. tier_c.matched_lines is emptied and tier_c.lines_removed set to true; a fix-PR link keeps its source, offsets
// and URL (a public address, not task text). Ids, tiers, states and counts stay.
//   node scripts/ids-only.mjs reports/<benchmark>/results.jsonl
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

export function idsOnly(r) {
  const o = { ...r };
  if (o.tier_c) o.tier_c = { ...o.tier_c, matched_lines: [], lines_removed: true };
  return o;
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = process.argv[2];
  if (!file) { console.error('usage: node scripts/ids-only.mjs <results.jsonl>'); process.exit(2); }
  const rows = fs.readFileSync(file, 'utf8').split('\n').filter((l) => l.trim()).map((l) => JSON.stringify(idsOnly(JSON.parse(l))));
  fs.writeFileSync(file, rows.join('\n') + '\n');
}
