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
---
```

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

1. Read its front matter. Compare its `commit` with `HEAD` on the paths it
   cites (`git diff --stat <commit>..HEAD -- <paths>`). Without Git, treat it
   as unverified.
2. Reuse findings whose evidence paths did not change, re-checking any finding
   the current conclusion depends on; refresh the changed parts instead of
   rescanning everything.
3. List the reused reports in `reused:` and say in the report header what was
   reused and what was refreshed.

Earlier reports are an index, never current truth.
