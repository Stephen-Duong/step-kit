---
name: review
description: >
  Code review against a personal rule set split by language (C#, JavaScript,
  TypeScript, HTML/CSS, T-SQL) and four criteria: syntax matching the
  platform version (VER), edge cases and null/undefined checks on every
  response, input and loop (NULL), infinite loops and unbounded retries (LOOP),
  and security (SEC). Rules whose weakness is in the OWASP Top 10:2025 carry
  a "/OWASP" severity suffix (Critical/OWASP) and their OWASP category. Two modes: BUSINESS reviews the current code of one
  business flow on the current branch, without Git history or other branches;
  BRANCH reviews a branch or commit and may use diffs. Always confirms what to
  review first through direct pick-or-type questions (no mode to type) and
  stops when no target is given. Reports where each violation
  is, which rule it breaks, and a standard fix direction; never edits code and
  never analyses the business itself. Also triggers on Vietnamese requests such
  as "review code", "rà code", "soát code", "kiểm tra code", "review nhánh",
  "review commit", "review luồng", "check bảo mật", "check null".
---

# Code Review

## Purpose

Find code that breaks the rules in `rules/` and say, for each finding, where it
is (`file:line`), which rule it breaks, and how to fix it by a standard. This
is a code review only:

- In BUSINESS mode the business name only locates the files of that flow.
  Never explain the business, describe the flow, or draw diagrams.
- Never fix code. No Edit or Write on any file but the report this review
  creates (Storage), no `--fix`, no patches applied. Fix directions live in the report only.
- Report only rule violations. Never add general advice ("nên viết code sạch
  hơn") or praise, and never list code that breaks no rule.

## Files

| File | Read when |
|---|---|
| `rules/common.md` | Always: criteria, severity, `/OWASP` suffix and OWASP Top 10:2025 categories, status, rule ID format, version baseline, how to add rules |
| `baseline.json` | Always: global version baseline, overridden by the repo's `.step/review.json` |
| `rules/csharp.md` | Reviewed files include `.cs`, `.cshtml`/`.razor`/`.aspx`/`.ascx`/`.ashx`/`.asmx` server code, `web.config`/`app.config`, `appsettings*.json`, `Program.cs`/`Startup.cs`, `.csproj`/`packages.config`/`Directory.Packages.props` |
| `rules/javascript.md` | `.js`, `.jsx`, `.mjs`, `.cjs`, inline `<script>` in any markup file, `package.json`; also before `typescript.md` |
| `rules/typescript.md` | `.ts`, `.tsx` (adds to `javascript.md`) |
| `rules/html-css.md` | `.html`, `.htm`, markup of `.cshtml`/`.aspx`/`.ascx`/`.master`, `.css`, `.scss`, `.less` |
| `rules/sql.md` | `.sql`, stored procedures, and SQL text embedded in C# or JS strings |

Load only the rule files the reviewed files need, and only the criteria
chosen. A mixed file (for example `.cshtml` with Razor, markup and script) is
reviewed with every matching rule file, each part by its own rules.

## Workflow

1. **Opening asks**: two AskUserQuestion calls, mode/criteria/output, then the
   target picked or typed by the user (below). No target → stop.
2. **Scope**: build the file list for the mode, then confirm it with the
   user. No confirmation → stop.
3. **Baseline**: settle the version baseline per language
   (`rules/common.md`, Version baseline).
4. **Review**: read every file in scope in full and apply the loaded rules.
   For a large scope, use subagents (Large scope).
5. **Verify**: re-read the cited lines of every finding before it goes into
   the report; drop findings that do not hold.
6. **Report**: chat output, then the zukai report unless output is chat only
   (Output, Storage).

## Invocation

The normal call has no parameters: `/step:review`, or a plain request such as
"review code", "rà code giúp tôi". Everything is then chosen or typed in the
two opening asks; the user never has to type a mode.

Parameters are optional shortcuts, never required. When given, they only
preselect answers; the asks below still run:

```text
/step:review
/step:review đặt lịch khám
/step:review feature/ABC-123
/step:review commit a1b2c3d
```

Free text after the command is a target hint: a commit hash or an existing
branch name points to BRANCH, anything else to BUSINESS. `criteria=`
(`VER,NULL,LOOP,SEC`), `output=` (`report` or `chat`; `md` from earlier
versions means `report`) and `base=` are also accepted.

## Opening Asks: Pick or Type, Never Guess

Before reading any repository file other than the light lookups named below,
make two AskUserQuestion calls. Write every question and option in the user's
language with the keyword in parentheses; mark the suggested option
`– gợi ý`. Every target question lets the user type through Other; say so in
the question text ("chọn bên dưới hoặc nhập ở ô Other").

### Ask 1: what kind of review

1. **Kiểu review**: `Theo nghiệp vụ (BUSINESS)`: code hiện tại trên nhánh
   đang đứng, không dùng lịch sử Git; `Theo nhánh / commit (BRANCH)`: được
   dùng diff. When the free-text hint points to one, mark it `– gợi ý`.
2. **Tiêu chí**: `Cả 4 tiêu chí (all) – gợi ý`, `Chỉ bảo mật (SEC)`,
   `Null/edge case và loop (NULL,LOOP)`, `Chỉ version (VER)`; Other takes any
   combination.
3. **Đầu ra**: `Chat + report zukai (report) – gợi ý`, `Chỉ chat (chat)`.

A question fixed by a parameter (`criteria=`, `output=`) is left out of the
call; the mode question is always asked.

### Ask 2: what to review (options built from the chosen mode)

**BUSINESS**, one question `Review nghiệp vụ nào?`:

- First option: the free-text hint, when given, as `<hint> (đã nhập)`.
- Then up to two suggestions, each a short business name with where it came
  from in the description: subjects of `step:brainstorming` reports from
  `step-report.mjs list` (Storage), else names of controllers, pages or feature folders
  (file names only, read with Glob; no file contents).
- Last option: `Dừng (stop)`.
- The user usually types the business name through Other.

**BRANCH**, up to two questions in the same call. Light lookups allowed first:
`git rev-parse --abbrev-ref HEAD`, `git log -1 --format="%h %s"`,
`git branch --sort=-committerdate --format="%(refname:short)"` (first few), and
which of `develop`, `main`, `master` exist.

1. `Review nhánh hoặc commit nào?`: the hint `(đã nhập)` when given; the
   current branch `<branch> (nhánh hiện tại)`; the latest commit
   `<hash> <subject> (commit mới nhất)`; one more recent local branch while
   room remains; Other to type any branch or commit.
2. `So với nhánh gốc nào? (chỉ dùng khi review nhánh)`: the existing base
   branches, the likeliest `– gợi ý`; skipped when `base=` is given. Ignored
   when the target is a commit.

Then announce mode, target, base, criteria and output in one line and go to
Scope.

**Stop rule.** End the run with one line, write nothing, and read no further
when any of these holds:

- Ask 2 gets no target (Other left empty, "không", "thôi");
- the user picks `Dừng (stop)` or dismisses either ask;
- BRANCH: the branch or commit does not exist locally (`git rev-parse
  --verify`), or the base cannot be settled;
- BUSINESS: the search finds no file for the target;
- the scope confirmation is not given.

The line says why, for example "Chưa có phạm vi review, dừng." Never pick a
target, branch, or file set in the user's place.

## Scope

### BUSINESS: current code, current branch

- **Git limits**: allowed only `git rev-parse --abbrev-ref HEAD`,
  `git rev-parse --short HEAD`, and `git status --porcelain` to record where
  the review ran. Never `git diff`, `git log`, `git blame`, `git show` of
  another ref, or anything that reads another branch or history. Files are
  read from disk as they are now, uncommitted changes included.
- **Locate the flow**: when `step-report.mjs list` (Storage) shows a
  `step:brainstorming` DOMAIN or TRACE report for the same subject, use only its evidence paths as
  a starting file list. Otherwise search by the target's keywords (Vietnamese
  and English, plus likely identifiers) across controllers, pages and
  code-behind, services, repositories, stored procedures, scripts and views,
  then follow calls one level in each direction. Keep only files that run in
  this flow.
- **Project-level files** (when SEC is chosen): add the configuration and
  manifests of each project that holds a file of the flow: `web.config`,
  `appsettings*.json`, `Program.cs`/`Startup.cs`/`Global.asax`, `.csproj`,
  `packages.config`, `Directory.Packages.props`, `package.json`. They carry
  CS-SEC-14/19/20/23/25 and JS-SEC-11/12.
- **Confirm**: show the list grouped by language with a file count and a
  one-line reason per file ("gọi từ BookingController.Create"), then ask
  `Review đúng <n> file này?` with `Đúng (confirm)` and `Dừng (stop)`; the
  user adds or removes files through Other.

### BRANCH: branch or commit

- **Commit**: files from `git show --name-status --format= <commit>`; the
  change is that commit's diff.
- **Branch**: base from Ask 2 (or `base=`), else the first that exists of
  `origin/HEAD`'s target, `develop`, `main`, `master`; files from
  `git diff --name-status <base>...<branch>`. A branch that exists only as
  `origin/<branch>` is read from that ref.
- **Read without touching the working tree**: file content at the reviewed
  ref comes from `git show <ref>:<path>`; line numbers are those of that
  version. Never checkout, switch, stash, reset, fetch, pull, merge, rebase,
  commit, push or clean.
- **Confirm**: show the base, the ref and short hash, and the changed files
  grouped by language (deleted files are skipped), then ask as in BUSINESS.
  Over 150 changed files: say so in the question and suggest narrowing to
  folders.
- **Main vs pre-existing**: a finding is **main** when the violating line was
  added or changed, or when a changed line makes it reachable (a new caller of
  an unsafe method). Violations elsewhere in the touched files are
  **pre-existing**; report them in their own section. Untouched files are not
  reviewed. CS-SEC-25/JS-SEC-12 (vulnerable libraries) apply only when a
  manifest or library file is in the diff.

### Always excluded

`bin/`, `obj/`, `node_modules/`, `packages/`, `dist/`, `build/`, `wwwroot/lib/`,
`vendor/`, `*.min.js`, `*.min.css`, `*.map`, `*.designer.cs`,
`*.Designer.cs`, `Reference.cs`, migrations snapshots, generated code (files
marked `<auto-generated>`), bundled third-party libraries, and anything in the
`exclude` list of `.step/review.json`. Excluded files that the flow uses are
named in the report's limitations. One exception: for CS-SEC-25/JS-SEC-12 the
version of an excluded third-party library is read from its file name, its
header comment or the manifest; its code is still not reviewed.

## Review Procedure

- Read each file in full; a finding needs the surrounding code, not a grep hit.
  Trace a value back to where it enters (request, response, database, DOM,
  storage, configuration) before deciding a NULL or SEC finding.
- Apply each loaded rule's "Báo khi" and "Không báo khi". When a rule's
  condition is unclear in this code, the finding gets status `Cần xác minh`
  with what is missing; never state it as certain.
- A line that breaks several rules gets one finding under the most severe rule
  (on a tie, the `/OWASP` rule); the others are listed in that finding as
  "Rule liên quan".
- Copy the severity label from the rule as written: a rule with `/OWASP` gives
  `Critical/OWASP`, `High/OWASP`...; a rule without it gives the plain level.
  Lowering a level keeps the suffix. Never add `/OWASP` or an OWASP category
  that the rule file does not give.
- The same rule broken several times in one file is one finding that lists
  every line (`OrderService.cs:142, 188, 230`) and quotes the first.
- VER findings in the "too old" direction (old syntax that still works) are
  reported per file in BUSINESS mode, one finding per file and rule with the
  line count, never per line; in BRANCH mode only on changed lines.
- Files inside a `legacy` folder of `.step/review.json` get no VER "too old"
  findings; NULL, LOOP and SEC still apply.
- Never run the code, build, tests, linters or package installs.

## Large Scope

Above about 40 files or 8,000 lines, split the files by language (and by folder
inside a language when still large) and give each part to a `general-purpose`
subagent on the `sonnet` model (Agent tool `model: "sonnet"`), at most four at
a time. Each brief contains: the file list, the mode
and, in BRANCH mode, the ref and base, the chosen criteria, the baseline, the
paths of the rule files to read, the finding format from Output, and these
limits: read only, edit nothing, run no Git command that changes state, report
only rule violations. Merge the returned findings, remove duplicates, and
re-read the lines of every Critical and High finding yourself before
reporting it.

## Output

Write in the user's language; keep code, identifiers and rule IDs as they are.

### Report structure

Each numbered part is one section of the `step-review` template, by the id in
brackets; a saved review keeps all five, in order, never renamed.

1. [`summary`] **Header** (3–4 lines): mode, target, repository, branch and short hash (and
   base in BRANCH mode), files reviewed, criteria, baseline per language.
2. [`totals`] **Tổng hợp**: count of findings by severity × criterion; the `Trong đó
   OWASP` column counts the findings of that row whose rule has `/OWASP`.

   | | VER | NULL | LOOP | SEC | Tổng | Trong đó OWASP |
   |---|---|---|---|---|---|---|
   | Critical | | | | | | |
   | High | | | | | | |
   | Medium | | | | | | |
   | Low | | | | | | |

   Then a second table, **Theo OWASP Top 10:2025**, with one row per category
   that has findings (`A05 Injection | 3`); a finding mapped to two categories
   counts in each. Omit the table when no finding is OWASP.

3. [`findings`] **Lỗi** (BRANCH: **Lỗi chính**): one block per finding, ordered by
   severity, then file, then line:

   ````markdown
   ### [Critical/OWASP] CS-SEC-01 · Ghép chuỗi vào câu SQL (SQL injection)
   - Vị trí: `Services/OrderService.cs:142`
   - Trạng thái: Chắc chắn
   - OWASP: A05:2025 Injection (CWE-89)
   - Code hiện tại:
     ```csharp
     var cmd = new SqlCommand("SELECT * FROM Orders WHERE Id = " + id, conn);
     ```
   - Vi phạm: `id` lấy từ `Request.QueryString["id"]` (dòng 120) được ghép thẳng vào câu SQL.
   - Hướng fix:
     ```csharp
     var cmd = new SqlCommand("SELECT * FROM Orders WHERE Id = @id", conn);
     cmd.Parameters.Add("@id", SqlDbType.Int).Value = id;
     ```
   - Tham chiếu: OWASP SQL Injection Prevention Cheat Sheet
   ````

   - **Vị trí**, **rule**, **code hiện tại** and **hướng fix** are mandatory; a
     finding missing any of them is dropped.
   - **Code hiện tại** quotes only the violating lines (at most about 8).
   - **Vi phạm** is one or two sentences about the code: where the value comes
     from and why it breaks the rule. No business explanation.
   - **Hướng fix** follows the rule's "Đúng" example adapted to this code;
     never invent a fix that contradicts the rule file.
   - **Trạng thái** is `Chắc chắn` or `Cần xác minh: <what is missing>`.
   - **OWASP** copies the rule's `- OWASP:` line; omit the line when the rule
     has none (its heading then shows the plain level, `[Critical]`).
   - **Tham chiếu** names the rule's public reference (OWASP, Microsoft Learn,
     MDN, TypeScript Handbook, jQuery API docs); omit the line when the rule
     has none. Never cite a scanner or tool name.

4. [`pre-existing`] **Lỗi có sẵn** (BRANCH only): same blocks, compact: Vị
   trí, rule, one line of violation, hướng fix. BUSINESS writes `Không áp
   dụng (BUSINESS).`
5. [`limits`] **Giới hạn**: excluded files the flow uses, unknown baselines and the
   assumption made, findings left `Cần xác minh`, parts not reviewed.

### Chat vs report

- `report`: chat shows the header, the summary, every Critical and High block, and
  a table of Medium and Low findings (mức | vị trí | rule | hướng fix một
  dòng; mức keeps `/OWASP`),
  then the report folder and `report.html`. The report holds every block in
  full.
- `chat`: everything in chat, nothing written.
- No findings: say so with the files and criteria covered; still save the
  report in `report` output, with `Không có.` under `findings`.

## Storage

`<skill-dir>` is the folder that contains this `SKILL.md` (Claude Code
substitutes it here: `${CLAUDE_SKILL_DIR}`); `<step-dir>` is the `step`
plugin folder, two levels above it. Earlier reports come from
`node "<step-dir>/scripts/step-report.mjs" list`, which also reads the old
`docs/step/index.md`.

- Unless output is chat only, the review is a zukai report folder made from
  the `step-review` template: `new --skill review --mode <BUSINESS|BRANCH>`,
  write the five sections, then `finish`, by
  `<step-dir>/references/report-output.md`. `--title` is "Review: <target>".
- `--meta` for this skill:

  ```json
  {
    "subject": "<business name | branch | commit>",
    "criteria": ["VER", "NULL", "LOOP", "SEC"],
    "repository": "<name>",
    "branch": "<current branch (BUSINESS) | reviewed branch (BRANCH)>",
    "commit": "<short hash of HEAD (BUSINESS) | reviewed ref (BRANCH)>",
    "base": "<base branch and short hash, BRANCH only>",
    "worktree": "clean | dirty (<n> changed files), BUSINESS only",
    "filesReviewed": 0,
    "findings": {"critical": 0, "high": 0, "medium": 0, "low": 0, "owasp": 0},
    "owasp": {"A01": 0, "A05": 0},
    "baseline": {"csharp": "7.3", "javascript": "ES2015", "sql": "SQL Server 2016"},
    "basedOn": ["<brainstorming report used as file map>"]
  }
  ```

  `owasp` holds only categories with findings and is left out when none.
- `--source`: every file a finding cites, plus the brainstorming report used
  as file map (by its folder).
- The report is the only write of this skill. Never overwrite or edit an
  earlier review, and never commit, push or publish reports; that is the
  user's call.

## Anti-patterns

- Starting a review without the opening asks, or guessing a target, a branch
  or a file set.
- Editing, formatting or "quick-fixing" any source file; checking out or
  fetching a branch.
- BUSINESS mode reading Git history, diffs or other branches.
- Explaining the business, the flow or the architecture instead of the code.
- Reporting a finding without `file:line`, rule ID, quoted code or fix.
- Stating an unconfirmed security or null risk as certain.
- Flooding the report with per-line "old syntax" findings in legacy code.
- Citing a scanner or tool name as the reference for a rule.
- Adding `/OWASP` or an OWASP category to a finding whose rule does not carry
  it, or dropping the suffix from one whose rule does.
- Overwriting or editing an earlier review, or adding, removing, renaming or
  reordering a section of the `step-review` template.

## Quality Gate

Before finishing, check that: both opening asks were made and a target
confirmed; the file list was confirmed; only the chosen criteria and needed
rule files were applied; every finding has location, rule, quoted code, fix
and status, and its lines were re-read; every severity label and OWASP line
matches its rule; BRANCH findings are split into main
and pre-existing; no file but the report was changed; unless output
is chat only, the report is saved and `finish` passed.
