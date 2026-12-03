# Leaklens report: TeleSWEBench

**By the rules, 1 medium task of 279 hands over its fix in the question (`128b8ea_medium`); hard 0 of 313. The rules flag 86 of 734 in all (Tier C, gold-patch lines in the question), but 84 are easy tasks and 1 more is medium by design, both explained below. Tier A/B was read by a model for the medium tier only (256 of 279 tasks, see "Model read" below): the question names or states the change in 147 of them, which follows from how the questions are written, not from an accident. Easy and hard were not read by a model, so their 0 is not "clean".**

## Flags outside the easy tier

| Task | Matched | What the question gives | Reading |
|---|---|---|---|
| `128b8ea_medium` | 6 of 9 added lines | The full new `convert_enum_str` signature, and the body in words: loop over the names, set `enum_val` on a match and return true, else log an error and return false. | Hands over the fix: the gold patch is that signature plus that body. |
| `eeaefed_medium` | 1 of 1 added line | The new test name `TEST(test_is_gscn_valid_given_band, mixed_bands)`, replacing `TEST(asd, asd)`. | By design: the commit is a rename (plus a one-line indentation change to a comment), so a question that asks for the rename must name it. Not counted as leakage. |

The easy tier's questions spell out the exact edits by design (84 of 142 flagged), so the easy count measures that design, not an accident. `summary.md` lists the flags hardest first, so these two come before the easy rows.

## Model read (medium tier)

The hosted Leaklens check (the same judge as `leaklens check --judge`, a free model, no money spent) read the medium tier, uploaded the way a customer uploads a file. Read 30 Nov to 2 Dec 2026; the page is public: https://leaklens.grain64.com/a/cefe688710e55a28f62f32aa0a101c7b

| | Tasks |
|---|---|
| Medium tier in the dataset | 279 |
| Not read: gold patch over the upload's 200,000-character field limit | 15 |
| Uploaded | 264 |
| Read | 256 |
| Failed (no answer from the model after one retry; not clean, not flagged) | 8 |
| **Flagged: Tier A, the question states the fix** | **98** (41 both runs agreed, 56 settled by a third run, 1 by the rules) |
| **Flagged: Tier B, the question points at the exact place** | **49** (11 agreed, 24 settled by a third run, 14 where the runs split) |
| Not flagged: the runs disagreed on whether it leaks | 53 |
| Not flagged: no leak found | 56 |

How to read it: the medium questions are written from the srsRAN commit and describe its changes, so a model finds the change named in more than half of them. That is the benchmark's design, and it is the number a lab should expect when it uses the medium questions as the problem statement. It does not say a model was trained on these tasks. Flags that only a third run settled, or where the runs split, are weaker than the 52 both runs agreed on. The 53 disputed tasks are neither flagged nor cleared.

- Not read (15, all `_medium`): `0dc638b`, `a4aa77d`, `d86f55a`, `b948c4c`, `79cd0b6`, `659667d`, `126b48b`, `8ea84c3`, `8933ffe`, `98f6c78`, `ac872f4`, `9a5883f`, `a807e5a`, `6a34b67`, `2948ae2`. Not clean: nobody read them.
- Failed (8): `635ddfa_medium`, `8d3ba0c_medium`, `41194d3_medium`, `97a2ddd_medium`, `df8a678_medium`, `202d72b_medium`, `18d1f53_medium`, `c44174d_medium`.
- `eeaefed_medium` is among the 41 agreed Tier A flags. The model is right that the question states the change; it is the rename task described above, so it is not counted as leakage in the headline.
- The 264 tasks took 3 days (30 Nov to 2 Dec) because the free model has a daily limit.

Checked by hand, 3 of the agreed Tier A flags, read against the srsRAN commit's gold patch:
- `c0436bf_medium`: the question gives the new `get_effective_code_rate` logic step by step (assert SCH present, return 0 with no UL-SCH bits, subtract the HARQ-ACK bits, the payload-bits formula). The gold patch is that function body. A real hand-over.
- `7864b14_medium`: the question says the default segment size goes from 1024 to 2048 and `init_byte_buffer_segment_pool` loses its segment-size argument. The gold patch is exactly `return 1024;` to `return 2048;` and the one-argument call. A real hand-over; the patch is tiny, so any sentence describing it gives it away.
- `0919631_medium`: the question says `to_number` in `lib/asn1/asn1_utils.cpp` casts each byte to `uint64_t` before shifting. The gold patch is that cast. A real hand-over.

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
- Easy and hard tiers: Tier A/B, where a sentence states or points to the fix, was not read (it needs a model, `--judge`). Medium: read, see "Model read". On SWE-bench Verified, Tier C found 18 of the 149 published flags.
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
