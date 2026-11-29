# Leaklens report: SWE-RPG

**1 of 163 tasks flagged by the rules (Tier C, gold-patch lines in the issue text), plus 1 task whose issue links the fix pull request. Tier A/B was not read, so the other tasks are not "clean".**

## Source

- Data: GitHub `Xin-Zhou-smu/SWE-RPG-Bench`, file `data/benchmark.jsonl`, commit `688ed7918cbcabe6c9d9b9f393fad1053b286dd9`
- Licence: **none stated** (no LICENSE file, and no licence on the GitHub repository). No licence means no right to redistribute was granted, so this report carries ids, tiers and counts only. Every quoted line was removed from `results.jsonl` (`tier_c.lines_removed: true`). The fix-PR link keeps its public URL.
- Text checked: the title and body of every issue linked to the task (`issues[]`). Gold patch: `patch`. `test_patch` is not used.

## Reproduce

From the root of this repository (Node 18.17 or later, no dependencies):

```sh
mkdir -p work
curl -sSfL -o work/swe-rpg-benchmark.jsonl https://raw.githubusercontent.com/Xin-Zhou-smu/SWE-RPG-Bench/688ed7918cbcabe6c9d9b9f393fad1053b286dd9/data/benchmark.jsonl
node scripts/convert-swe-rpg.mjs work/swe-rpg-benchmark.jsonl > work/swe-rpg.jsonl
node bin/leaklens.mjs check work/swe-rpg.jsonl --out reports/swe-rpg
node scripts/ids-only.mjs reports/swe-rpg/results.jsonl
```

`results.jsonl` and `summary.md` come out byte for byte the same. Engine: Leaklens release v15 or later (package 0.1.0; v17 gives the same bytes), methodology m1.1. Run on 29 Nov 2026. `--with-pr` also checks the pull request's title and body as discussion; it gives the same single flag.

## What was checked, and what was not

- Checked: Tier C, where 2 or more of the gold patch's added code lines (and at least half of them) appear word for word in the issue text, whitespace aside. Also checked: whether the issue links the fix pull request.
- Not checked: Tier A/B, where a sentence states or points to the fix. That needs a model (`--judge`) and was not run, so there was no model call and no cost. On SWE-bench Verified, Tier C found 18 of the 149 published flags.
- Not checked: fix-commit dates (needs local clones, `--repos`).
- Below the bar: 9 more tasks share at least one gold-patch line with the issue text but fall short of the Tier C rule.

## Checked by hand

`mockito__mockito-3349`: both of the patch's added code lines are in the issue text (whitespace-normalised) and are added lines of the gold patch. The issue asks for the null check the patch adds.

`grpc__grpc-java-12441` (link, not a flag): the issue text contains the URL of pull request 12441, which is the gold patch.

## Files

- `summary.md`: counts and the tasks to look at.
- `results.jsonl`: one line per task, with tier, state and matched-line counts. No task text.

Definitions: [DEFINITIONS.md](../../DEFINITIONS.md). A flag says the task text hands over the fix. It never says a model was trained on a task.
