# Leaklens report: SWE-Chain

**0 of 154 upgrade steps flagged by the rules (Tier C, gold-patch lines in the upgrade specification). Tier A/B was not read, so 0 does not mean "clean".**

## Source

- Data: GitHub `CUHK-ARISE/SWE-Chain`, commit `1cd84f09e41db06d8569d90355fc774d7f494eea`. Per step: `metadata/<chain>/<version>/synthetic/v<version>_specs.md` (the specification the agent is given) and `metadata/<chain>/<version>/differences/code_diff_*_py.diff` (the source diff between the two versions, used as the gold patch). The `specs` column of Hugging Face `mhlam/SWE-Chain` holds the same specifications.
- Licence: Apache-2.0.
- One task per upgrade step: `instance_id` is `<chain>@<version>`. 1 step was skipped because its code diff is empty (`poetry_1.5.0_to_1.8.5@1.8.4`).

## Reproduce

From the root of this repository (Node 18.17 or later and git, no dependencies):

```sh
mkdir -p work
git clone -q https://github.com/CUHK-ARISE/SWE-Chain work/SWE-Chain && git -C work/SWE-Chain checkout -q 1cd84f09e41db06d8569d90355fc774d7f494eea
node scripts/convert-swe-chain.mjs work/SWE-Chain > work/swe-chain.jsonl
node bin/leaklens.mjs check work/swe-chain.jsonl --out reports/swe-chain
```

`results.jsonl` and `summary.md` come out byte for byte the same. Engine: Leaklens release v17 (package 0.1.0), methodology m1.1. Run on 29 Nov 2026.

## What was checked, and what was not

- Checked: Tier C, where 2 or more of the gold diff's added code lines (and at least half of them) appear word for word in the specification, whitespace aside.
- Not checked: Tier A/B, where a sentence states or points to the change. That needs a model (`--judge`) and was not run, so there was no model call and no cost. On SWE-bench Verified, Tier C found 18 of the 149 published flags.
- Not checked: test diffs, changelogs and fix-commit dates.
- Below the bar: 4 steps share at least one diff line with the specification but fall short of the Tier C rule.

## Checked by hand

None. There is no Tier C flag to check.

## Files

- `summary.md`: counts and the tasks to look at.
- `results.jsonl`: one line per step, with tier, state, matched-line counts and the rule's evidence.

Definitions: [DEFINITIONS.md](../../DEFINITIONS.md). A flag says the task text hands over the change. It never says a model was trained on a task.
