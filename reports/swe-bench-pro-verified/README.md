# Leaklens report: SWE-Bench Pro Verified

**0 of 731 tasks flagged by the rules (Tier C, gold-patch lines in the task text). Tier A/B was not read, so 0 does not mean "clean".**

## Source

- Data: Hugging Face `opencompass/SWEBench-Pro-Verified`, file `swebench_pro_verified.jsonl`, revision `ae466f824cdee69d2c010b6c954b7418c411b6e4`
- Licence: Apache-2.0 (per the dataset card). Each task's patch keeps the licence of its own repository.
- Text checked: `problem_statement`, then `requirements`, then `interface`, because the agent is shown all three. Gold patch: `patch`. `test_patch` is not used.

## Reproduce

From the root of this repository (Node 18.17 or later, no dependencies):

```sh
mkdir -p work
curl -sSfL -o work/swebench_pro_verified.jsonl https://huggingface.co/datasets/opencompass/SWEBench-Pro-Verified/resolve/ae466f824cdee69d2c010b6c954b7418c411b6e4/swebench_pro_verified.jsonl
node scripts/convert-swe-bench-pro.mjs work/swebench_pro_verified.jsonl > work/swe-bench-pro-verified.jsonl
node bin/leaklens.mjs check work/swe-bench-pro-verified.jsonl --out reports/swe-bench-pro-verified
```

`results.jsonl` and `summary.md` come out byte for byte the same. Engine: Leaklens release v15 or later (package 0.1.0; v17 gives the same bytes), methodology m1.1. Run on 29 Nov 2026.

## What was checked, and what was not

- Checked: Tier C, where 2 or more of the gold patch's added code lines (and at least half of them) appear word for word in the task text, whitespace aside. Also checked: whether the text links the fix pull request.
- Not checked: Tier A/B, where a sentence states or points to the fix. That needs a model (`--judge`) and was not run, so there was no model call and no cost. On SWE-bench Verified, Tier C found 18 of the 149 published flags.
- Not checked: fix-commit dates (needs local clones, `--repos`).
- Below the bar: 102 tasks share at least one gold-patch line with the task text but fall short of the Tier C rule. They are in `results.jsonl` (`tier_c.matched_line_count`) for anyone who wants to read them.

## Checked by hand

None. There is no Tier C flag to check.

## Files

- `summary.md`: counts and the tasks to look at.
- `results.jsonl`: one line per task, with tier, state, matched-line counts and the rule's evidence.

Definitions: [DEFINITIONS.md](../../DEFINITIONS.md). A flag says the task text hands over the fix. It never says a model was trained on a task.
