# Leaklens report: SWE-RPG

**1 of 163 tasks flagged by the rules (Tier C, gold-patch lines in the issue text), plus 1 task whose issue links the fix pull request. A model also read all 163 tasks (Tier A/B, see "Model read" below) and flagged 21: 6 where the issue states the fix and 15 where it points at the exact place.**

## Model read

The hosted Leaklens check (the same judge as `leaklens check --judge`, a free model, no money spent) read all 163 tasks, uploaded the way a customer uploads a file, as a private audit (no licence is stated, so no task text is quoted here: ids and counts only, plus one sentence in our own words on each of three tasks we checked by hand). Read 2 and 3 Dec 2026. 163 read; 7 failed on the first pass and all 7 came back on one retry, so none is left failed.

| | Tasks |
|---|---|
| Flagged: Tier A, the issue states the fix | 6 (3 both runs agreed, 3 settled by a third run) |
| Flagged: Tier B, the issue points at the exact place | 15 (8 agreed, 6 settled by a third run, 1 where the runs split) |
| Links the fix pull request | 1 (`grpc__grpc-java-12441`, as above) |
| Not flagged: the runs disagreed | 24 |
| Not flagged: no leak found | 117 |

Tier A: `mockito__mockito-3349`, `OpenRefine__OpenRefine-7553`, `langchain4j__langchain4j-2192` (agreed); `TheAlgorithms__Java-6333`, `TheAlgorithms__Java-7065`, `GoogleContainerTools__jib-4345` (settled by a third run, so weaker).
Tier B, agreed: `mockito__mockito-3335`, `mockito__mockito-3499`, `OpenAPITools__openapi-generator-18504`, `mapstruct__mapstruct-3492`, `spotbugs__spotbugs-3160`, `TheAlgorithms__Java-6818`, `TheAlgorithms__Java-7011`, `pylint-dev__pylint-10628`. Tier B, settled by a third run or split: `junit-team__junit-framework-4474`, `alibaba__nacos-12343`, `alibaba__nacos-12582`, `TheAlgorithms__Java-6566`, `TheAlgorithms__Java-6799`, `pypa__pip-13124`, `matplotlib__matplotlib-30019`.

The rules' one flag (`mockito__mockito-3349`) is among the agreed Tier A ones. The other 20 model flags are sentences, not copied lines, which the rules cannot see: the model read finds 21 where the rules found 1. The 24 disputed tasks are neither flagged nor cleared.

Checked by hand, the 3 agreed Tier A flags, against the gold patch:
- `mockito__mockito-3349`: the issue suggests the same null check in `Only.verify`, next to the code it copies from. The patch adds that null check. A real hand-over.
- `OpenRefine__OpenRefine-7553`: the issue lists the three checks (null array, index out of range, otherwise `asInt(def)`). The patch is those three checks. A real hand-over.
- `langchain4j__langchain4j-2192`: the issue says to change `Document.from(text)` to `Document.from(text, metadata)`. That is the core line. The patch also adds an `includeMetadata` option and new constructors around it, so the issue gives the one-line fix, not the whole diff.

## Source

- Data: GitHub `Xin-Zhou-smu/SWE-RPG-Bench`, file `data/benchmark.jsonl`, commit `688ed7918cbcabe6c9d9b9f393fad1053b286dd9`
- Licence: **none stated** (no LICENSE file, and no licence on the GitHub repository). No licence means no right to redistribute was granted, so this report carries ids, tiers and counts, plus a one-sentence note in our own words on each hand-checked task, and no task text. Every quoted line was removed from `results.jsonl` (`tier_c.lines_removed: true`). The fix-PR link keeps its public URL.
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
- Tier A/B, where a sentence states or points to the fix, was read by a model: see "Model read" above. On SWE-bench Verified, Tier C found 18 of the 149 published flags.
- Not checked: fix-commit dates (needs local clones, `--repos`).
- Below the bar: 9 more tasks share at least one gold-patch line with the issue text but fall short of the Tier C rule.

## Checked by hand

`mockito__mockito-3349`: both of the patch's added code lines are in the issue text (whitespace-normalised) and are added lines of the gold patch. The issue asks for the null check the patch adds.

`grpc__grpc-java-12441` (link, not a flag): the issue text contains the URL of pull request 12441, which is the gold patch.

## Files

- `summary.md`: counts and the tasks to look at.
- `results.jsonl`: one line per task, with tier, state and matched-line counts. No task text.

Definitions: [DEFINITIONS.md](../../DEFINITIONS.md). A flag says the task text hands over the fix. It never says a model was trained on a task.
