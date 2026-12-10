# Storage and Reuse

## Where reports go

- Report: `docs/step/brainstorming/<YYYY-MM-DD>-<mode>-<slug>.<md|html>`,
  unless the project's instructions designate another location. `<slug>` is
  the subject in lowercase ASCII with hyphens (`order-cancellation`); ROOT uses
  `project`. When the file exists, add a numeric suffix; never overwrite.
- A Markdown report starts with front matter; an HTML report carries the same
  fields as JSON in an HTML comment on the first line of `<body>`
  (`<!-- step-meta {...} -->`), with no script:

```yaml
---
skill: step:brainstorming
mode: TRACE
subject: order cancellation
depth: overview
audience: business
repository: <name>
branch: <branch>
commit: <short hash>
worktree: clean | dirty (<n> changed files)
date: <YYYY-MM-DD>
reused: [<earlier report paths>]
diagrams: [<zukai combined file paths>]
sources:
  - src/Orders/OrderService.cs
  - src/Orders/OrderStatus.cs
  - db/migrations/0042_add_cancel_reason.sql
---
```

## Sources of a report

`sources:` lists every file a finding of the report came from, so a later run
can tell which findings the code has left behind.

- One entry per file, as a path from the project root with forward slashes and
  nothing else: no line number, no remark, no folder, no pattern. Line ranges
  stay in the evidence table.
- A file read and not used is left out. A file that decides a finding is in,
  also when it is configuration, a migration, a test, or a document.
- Files that only a subagent read count once their finding is used (SKILL.md,
  Large Repositories, re-read rule).
- Every path in the evidence table appears here, and nothing else does.

After the report file is written, record the sources once, from the project
root (`<skill-dir>` is the folder of this skill's `SKILL.md`):

```bash
node "<skill-dir>/scripts/sources.mjs" record <report path>
```

It writes `<report path without extension>.sources.json` next to the report: a
SHA-256 of each listed file (CRLF is hashed as LF). Exit 0: say in the chat
summary how many files were recorded. Exit 1: nothing was written; its JSON
names each `invalid` entry with the reason and each `missing` file. Fix
`sources:` in the report you just wrote (this is the one edit allowed to a
saved report, and only to that field), then record again. A missing file is
usually a mistyped path; never drop it to make the command pass unless the
finding it supports is dropped too. `chat` output has no report file, so it
has no record; say so in the reply.

- Index: `docs/step/index.md`, shared by every `step:*` skill. Create it when
  missing with a title and this table; add one row per saved report, newest
  first; never edit or delete other rows. `Based on` lists the reused
  reports (or `—`), `Diagrams` the zukai combined files:

```markdown
| Date | Skill | Mode | Subject | Commit | Report | Based on | Diagrams |
|---|---|---|---|---|---|---|---|
```

  `step:qa` saves reviews under `docs/step/qa/` and `step:review` saves code
  reviews under `docs/step/review/`; both add rows to this same index.
  Rows with skill `step:report` or `step-report` may exist from earlier runs.

Never commit, push, or publish these files; leave that to the user.

## Reuse

Right after the opening call, read `docs/step/index.md` (and, for older runs,
`docs/project-brainstorming/`). For each earlier report whose mode and subject
overlap the current scope:

1. Check it against the code as it is now, in one call for all of them:

   ```bash
   node "<skill-dir>/scripts/sources.mjs" check <report path>...
   ```

   Read each report's `status`. `unchanged`: none of its source files changed
   since it was recorded. `changed`: `changed` and `deleted` list the files
   that moved on. `no-record` (reports written before 1.10.0, or by hand):
   compare its `commit` with `HEAD` on the paths its evidence table cites
   (`git diff --stat <commit>..HEAD -- <paths>`), and treat it as unverified
   without Git. A `hint` that every file is deleted means the root is wrong:
   check one path exists and run again with `--root <project>`.
2. Reuse findings whose evidence files did not change, re-checking any finding
   the current conclusion depends on. For a changed or deleted file, re-read
   it and whatever its changes now call, and refresh only the findings it
   supports; keep the IDs and wording of findings the code still supports, so
   the reader can compare the two reports. A deleted file: search for the
   names the finding cites before concluding the behavior is gone.
3. List the reused reports in `reused:` and say in the report header what was
   reused and what was refreshed.

Earlier reports are an index, never current truth.
