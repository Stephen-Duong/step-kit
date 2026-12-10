# Report output: zukai report folders

Every saved report of `step:brainstorming`, `step:qa` and `step:review` is a
zukai report: a folder `reports/<yyyymmdd>_<slug>/` (or the project's own
`reportsDir`) holding `report.md`, `report.html`, `report.json` and `step.json`.
The zukai labs console lists, renders and polishes these reports like its own,
and every run of one skill and mode has the same outline, because the outline
comes from a fixed template, not from the writer.

`<step-dir>` is the `step` plugin folder: two levels above the skill's
`<skill-dir>`. Run the script with `node` from the project root; it finds a
Node 22.13+ for the zukai CLI by itself, so the default `node` may be older.
Each command prints one JSON object.

## Templates

| Skill | Mode | Template |
|---|---|---|
| step:brainstorming | ROOT, DOMAIN, TRACE, CHANGE | `step-brainstorming-<mode>` |
| step:qa | any | `step-qa` |
| step:review | BUSINESS, BRANCH | `step-review` |

The templates live in `<step-dir>/report-templates/`; the script saves them to
the user's zukai templates when they are missing or older. Section ids are
fixed English slugs and the headings Vietnamese; the report's language is the
user's language (`--lang`), and only the section text follows it.

## Steps

1. **Check** once, before exploring:
   `node "<step-dir>/scripts/step-report.mjs" env`.
   Exit 0: zukai output. Exit 3: zukai cannot run (its JSON gives the reason);
   the report goes to `docs/step/<skill>/` as one Markdown file with the same
   outline, and the chat summary says why.
2. **Create** the report after the analysis, once the findings and their
   files are settled, because zukai fixes a report's sources at creation:

   ```bash
   node "<step-dir>/scripts/step-report.mjs" new --skill <skill> --mode <MODE> \
     --title "<title>" --lang <user language tag> --meta '<json>' \
     [--runs <zukai run slug>,...] --source <path> --source <path> ...
   ```

   - `--meta` is one JSON object (or `@file`) with at least `subject`,
     `repository`, `branch`, `commit`, plus the skill's own fields (each
     skill's Storage section). It goes to `step.json`; never edit that file.
   - `--source`, once per file a finding came from (the skill's sources
     rules): a path from the project root with forward slashes, no line
     number, folder or pattern. An earlier step report used as input is given
     as its folder (`reports/<yyyymmdd>_<slug>`). Exit 2 lists invalid values.
   - `--runs` names the zukai run folders (`diagrams/<run-slug>/`, the slug
     only) drawn for this report; their pictures appear under the section the
     template marks for diagrams, and their description tables under the
     evidence section.
   - The reply gives `report` (the folder), `file` (`report.md`) and the
     `sections` with each guide. Never create two reports for one run.
3. **Write** `report.md`: keep the `# <title>` line, every `## <heading>` and
   every `<!-- zukai:section id="..." -->` marker exactly as written, and put
   the text under each marker, in the order given. Nothing comes before the
   first section or after the last one.
   - Every section gets text. A section the mode or depth does not expand
     gets one line: `Không mở rộng (overview).` (or `Không có.` when there is
     nothing to say); it is never removed, renamed or moved.
   - A guide says what a section holds; it never decides what to read or run.
   - Write no diagram syntax: the diagram sections describe the runs, which
     zukai shows below the text.
   - A picture is a file in the report's `assets/`, cited as
     `![alt](assets/<file>)`.
4. **Finish**: `node "<step-dir>/scripts/step-report.mjs" finish <report>`.
   It checks the outline (every section, in order, none empty), runs zukai's
   `report check` and `report render`, and records a hash of each source file
   in `step.json`. Exit 2 lists what to fix: fix `report.md` and finish again.
   A wrong `--source` cannot be edited out of `report.json`: create the report
   again with the right sources and tell the user which folder to delete
   (never delete it yourself). The chat summary gives the folder,
   `report.html`, the number of sources recorded, and zukai's warnings, if any.

## Earlier reports

`node "<step-dir>/scripts/step-report.mjs" list [--skill <name>]` lists step
reports newest first: zukai folders, `docs/step/<skill>/` fallbacks, and rows
of the old `docs/step/index.md` (`output: legacy`) from before step 1.11.

`node "<step-dir>/scripts/step-report.mjs" check <report>...` says, per
report, whether its source files changed since it was finished:
`unchanged`; `changed` with the `changed` and `deleted` files; `no-record`
(legacy reports) with the `git diff` to run instead. A `hint` that every file
is deleted means the root is wrong: pass `--root <project>`.

Earlier reports are an index, never current truth.

## Never

- Edit `report.json` or `step.json`, overwrite or delete a report, or edit
  another report.
- Commit, push or publish a report; that is the user's call.
- Write a report by hand without `new`, or deliver one whose `finish` failed
  without saying so.
