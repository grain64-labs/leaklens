# Leaklens check: swe-chain.jsonl

Methodology m1.1 · 154 tasks · deterministic rules only, no network and no model (add `--judge` for Tier A/B)

**0 of 154 tasks (0%): gold-patch lines in the issue or discussion (Tier C). Tier A/B not read.**

0 here is not "clean". Without `--judge` this run finds the patch-line kind only; on SWE-bench Verified that was 18 of the 149 published flags. Add `--judge` (your API key or a local endpoint) for the quoted-sentence kind (Tier A/B):

```sh
LEAKLENS_API_KEY="$YOUR_KEY" node bin/leaklens.mjs check work/swe-chain.jsonl --out reports/swe-chain --judge --model "$MODEL"
node bin/leaklens.mjs check work/swe-chain.jsonl --out reports/swe-chain --judge --base-url http://localhost:11434/v1 --model "$MODEL"
```

| Signal | Tasks |
|---|---|
| Tier C: gold-patch lines appear in the issue or discussion | 0 |
| Links the fix PR | 0 |
| Fix commit date | not checked (pass `--repos <dir>` with local clones) |

A flag means the task text hands over the fix. The fix commit date, when shown, is context and never makes a flag. A flag never says a model was trained on a task or memorised it.

Tier and state definitions: DEFINITIONS.md, or https://leaklens.grain64.com/methodology. Per-task evidence (matched lines, quotes with offsets, every check) is in results.jsonl.
