# Leaklens report: TeleSWEBench

**1 medium task of 279 hands over its fix in the question (`128b8ea_medium`); hard 0 of 313. The rules flag 86 of 734 in all (Tier C, gold-patch lines in the question), but 84 are easy tasks and 1 more is medium by design, both explained below. Tier A/B was not read, so the other tasks are not "clean".**

## Flags outside the easy tier

| Task | Matched | What the question gives | Reading |
|---|---|---|---|
| `128b8ea_medium` | 6 of 9 added lines | The full new `convert_enum_str` signature, and the body in words: loop over the names, set `enum_val` on a match and return true, else log an error and return false. | Hands over the fix: the gold patch is that signature plus that body. |
| `eeaefed_medium` | 1 of 1 added line | The new test name `TEST(test_is_gscn_valid_given_band, mixed_bands)`, replacing `TEST(asd, asd)`. | By design: the commit is a rename (plus a one-line indentation change to a comment), so a question that asks for the rename must name it. Not counted as leakage. |

The easy tier's questions spell out the exact edits by design (84 of 142 flagged), so the easy count measures that design, not an accident. `summary.md` lists the flags hardest first, so these two come before the easy rows.

## Source

- Data: GitHub `prnshv/TeleSWEBench`, commit `11d2103f2e7817a2b01c9cbb041dbcef0d4d8faa`. Task text: `question` in `tele_swebench/dataset/bundled/{easy,medium,hard}.json`. Gold patch: the upstream srsRAN_Project commit diff stored in `tele_swebench/vendor/commit_metadata/<sha>.json`, limited to the task's `ground_truth_diff_files`. No srsRAN_Project fetch is needed.
- Licence: AGPL-3.0. `results.jsonl` quotes the matched lines, which come from TeleSWEBench's files and srsRAN_Project's code. Those quoted lines stay under AGPL-3.0.
- `instance_id` is the dataset's `id` (`<short sha>_<difficulty>`).

## Reproduce

From the root of this repository (Node 18.17 or later and git, no dependencies):

```sh
mkdir -p work
git clone -q https://github.com/prnshv/TeleSWEBench work/TeleSWEBench && git -C work/TeleSWEBench checkout -q 11d2103f2e7817a2b01c9cbb041dbcef0d4d8faa
node scripts/convert-teleswebench.mjs work/TeleSWEBench > work/teleswebench.jsonl
node bin/leaklens.mjs check work/teleswebench.jsonl --out reports/teleswebench
```

`results.jsonl` and `summary.md` come out byte for byte the same. Engine: Leaklens release v17 (package 0.1.0), methodology m1.1. Run on 29 Nov 2026.

## What was checked, and what was not

- Checked: Tier C, where 2 or more of the gold patch's added code lines (and at least half of them) appear word for word in the question, whitespace aside. A one-line patch quoted whole also counts.
- Not checked: Tier A/B, where a sentence states or points to the fix. That needs a model (`--judge`) and was not run, so there was no model call and no cost. On SWE-bench Verified, Tier C found 18 of the 149 published flags.
- Not checked: fix-commit dates.
- Below the bar: 67 tasks share at least one gold-patch line with the question but fall short of the Tier C rule.

## Checked by hand

The top 3 in `summary.md` and both medium flags. For each one, the matched lines are word for word in the question (whitespace-normalised) and are added lines of the gold patch.

- `0568952_easy`: 17 of 17 lines. The question spells out the blocks to remove and the code to add, e.g. `static constexpr unsigned wait_between_ul_ccchs = 5;`.
- `69b7936_easy`: 15 of 20 lines. The question gives each replacement argument, e.g. `workers.get_du_high_executor_mapper().f1c_rx_executor(),`.
- `6b71a50_easy`: 113 of 117 lines. The question gives the new `inline` function signatures line by line.
- `128b8ea_medium`: 6 of 9 lines. The question gives the full new `convert_enum_str` signature.
- `eeaefed_medium`: 1 of 1 line. The question names the renamed test `TEST(test_is_gscn_valid_given_band, mixed_bands)`. Read against the srsRAN_Project commit (`tele_swebench/vendor/commit_metadata/eeaefed.json`, 29 Nov): its whole change is `TEST(asd, asd)` renamed to that name, plus one comment line re-indented in `lib/ran/band_helper.cpp`. By design: the task is the rename.
- `128b8ea_medium`, the same check: the commit adds `convert_enum_str` to `asn1_utils.h` and `asn1_utils.cpp`, and the question describes its loop, match and error path step by step. A real hand-over.

A script also checked every matched line of all 86 flags in the same way. None failed.

## Files

- `summary.md`: counts and the tasks to look at.
- `results.jsonl`: one line per task, with tier, state, matched lines and the rule's evidence.

Definitions: [DEFINITIONS.md](../../DEFINITIONS.md). A flag says the task text hands over the fix. It never says a model was trained on a task.
