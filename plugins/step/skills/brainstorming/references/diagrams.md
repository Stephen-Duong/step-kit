# Diagrams: delegated to zukai

This skill never draws. It writes no Mermaid, PlantUML, ASCII art, or other
diagram syntax in a report or in chat. Every diagram comes from the zukai
plugin's `zukai:draw` skill, called automatically once the findings are settled
and before the report file is written, so the report can link the result.

## What to draw

One `zukai:draw` call per run, chosen by mode:

| Mode | Diagram | `--kind` |
|---|---|---|
| ROOT | Deployed apps, data stores, queues, and external systems | `architecture` |
| DOMAIN | The main business flow of the capability; when the capability centers on one entity's lifecycle with three or more statuses, that lifecycle instead | `flowchart` or `state` |
| TRACE | The traced flow: `sequence` when the audience is `technical`, `activity` (swimlanes per actor or system) for `business` or `both` | `sequence` or `activity` |
| CHANGE | The as-is flow of the affected area | `activity` |

A second call is made only in DOMAIN with depth `detailed`, when both the
flow and the lifecycle matter. The CHANGE to-be flow does not exist in code, so
it is not drawn here; the report's next steps suggest
`/zukai:draw clarify` for it.

## How to call

Map the opening choices to zukai flags so zukai asks nothing:

- depth `overview` → `--scope overview`; `detailed` → `--scope detailed`
- audience → `--audience business|technical|both` (same value)
- always `--to drawio`
- mode `scout`, because the diagram must reflect the existing code

Invoke the Skill tool with skill `zukai:draw` and args:

```text
scout --kind <kind> --scope <scope> --audience <audience> --to drawio <subject>: <brief>
```

The brief is one paragraph in the user's language: what the diagram shows, the
participants or steps to include, and the entry points and paths already found,
so zukai's scout starts from them instead of rediscovering the repository. Name
only findings with status Observed or Inferred; never pass secrets or personal
data. zukai then runs its own scout, validation, review loop, and report.

## After zukai reports

- Record the run folder zukai names (by default `diagrams/<yyyymmdd>_<run-slug>/`)
  and its combined `.drawio` file.
- Pass the run's folder name to `new --runs` and the combined file to
  `diagrams` in `--meta` (`references/storage.md`): the rendered report then
  shows the run's pictures under the diagram section and its description
  tables under `evidence`, with no copying.
- In the report, the diagram section gives the relative path of the combined
  file, the list of diagrams in it, and one line on what each shows.
- Copy every zukai warning into the `scope` section's limitations, verbatim.

## When zukai is not available

When `zukai:draw` is not among the available skills, or its run fails: draw
nothing, keep the tables (step table, capability table, Impact Matrix), and
write in the diagram section "Chưa vẽ sơ đồ: zukai không khả dụng" (in the
user's language) with the reason. Never fall back to hand-written diagram syntax.

zukai is a declared dependency of the `step` plugin and ships in the same
`step-kit` marketplace. When it is missing, add to the limitations how to restore
it: `claude plugin install zukai@step-kit`, or `claude plugin enable zukai@step-kit`
when it is installed but disabled. Never install or enable it yourself.
