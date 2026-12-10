# Storage and Reuse

## Where reports go

A saved report is a zukai report folder made from the mode's template
(`step-brainstorming-<mode>`), by the steps in
`<step-dir>/references/report-output.md`; `<step-dir>` is two levels above
`<skill-dir>`. Read that file before writing. Without zukai the same outline
goes to `docs/step/brainstorming/` as Markdown (its step 1).

`--meta` for this skill:

```json
{
  "subject": "order cancellation",
  "depth": "overview",
  "audience": "business",
  "repository": "<name>",
  "branch": "<branch>",
  "commit": "<short hash>",
  "worktree": "clean | dirty (<n> changed files)",
  "scope": "<the scope line>",
  "basedOn": ["<earlier report folders reused>"],
  "diagrams": ["<zukai combined .drawio paths>"]
}
```

`--title` is the subject in the user's language ("Luồng hủy đơn hàng"); ROOT
uses the project name. `--runs` names the zukai run of this report
(`references/diagrams.md`).

## Outline

Each section of the mode's output contract has a fixed section id (the mode
reference gives it in brackets). Around them every brainstorming template has:

| Section | Holds |
|---|---|
| `summary` (first) | The answer in three to five sentences, then mode, depth, audience, repository, branch, commit, worktree. |
| `scope` (second) | The scope line, each required evidence-map row as covered or searched-not-found, reused reports and what was refreshed, limitations and zukai warnings. |
| `findings` | The evidence table of every finding, ordered as the mode reference orders them. |
| `next-steps` | Suggested deep dives or follow-ups with reasons. |
| `evidence` (last) | The semantic index and evidence appendix of the mode. |

Depth `overview` writes `Không mở rộng (overview).` under every section the
mode reference does not keep; `summary`, `scope`, `findings` and `evidence`
are always written (the evidence table condensed).

## Sources of a report

The `--source` values list every file a finding of the report came from, so a
later run can tell which findings the code has left behind.

- One entry per file, as a path from the project root with forward slashes and
  nothing else: no line number, no remark, no folder, no pattern. Line ranges
  stay in the evidence table.
- A file read and not used is left out. A file that decides a finding is in,
  also when it is configuration, a migration, a test, or a document.
- Files that only a subagent read count once their finding is used (SKILL.md,
  Large Repositories, re-read rule).
- Every path in the evidence table is a source, and nothing else is; an
  earlier report reused is a source by its folder.

`finish` records a SHA-256 of each source (CRLF is hashed as LF) and says how
many; say it in the chat summary. A missing file is usually a mistyped path;
never drop it to make the command pass unless the finding it supports is
dropped too. `chat` output has no report, so it has no record; say so in the
reply.

## Reuse

Right after the opening call, list earlier reports:
`node "<step-dir>/scripts/step-report.mjs" list --skill brainstorming` (it also
reads the old `docs/step/index.md`; for older runs, look in
`docs/project-brainstorming/` too). For each earlier report whose mode and
subject overlap the current scope:

1. Check it against the code as it is now, in one call for all of them:
   `node "<step-dir>/scripts/step-report.mjs" check <report>...`. Read each
   report's `status`. `unchanged`: none of its source files changed since it
   was finished. `changed`: `changed` and `deleted` list the files that moved
   on. `no-record` (reports from before 1.11, or written by hand): compare its
   `commit` with `HEAD` on the paths its evidence table cites
   (`git diff --stat <commit>..HEAD -- <paths>`), and treat it as unverified
   without Git.
2. Reuse findings whose evidence files did not change, re-checking any finding
   the current conclusion depends on. For a changed or deleted file, re-read
   it and whatever its changes now call, and refresh only the findings it
   supports; keep the IDs and wording of findings the code still supports, so
   the reader can compare the two reports. A deleted file: search for the
   names the finding cites before concluding the behavior is gone.
3. Put the reused reports in `basedOn` and as sources, and say in the `scope`
   section what was reused and what was refreshed.

Earlier reports are an index, never current truth. Never edit or delete an
earlier report, and never commit, push, or publish reports.
