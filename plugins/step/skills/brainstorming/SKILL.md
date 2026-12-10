---
name: brainstorming
description: >
  Build a business-oriented mental model of an existing software project for
  Product Managers and non-specialist stakeholders using repository evidence.
  Use for project reconnaissance (ROOT), business capability deep dives (DOMAIN,
  including FORCE BUSINESS), end-to-end business flow tracing (TRACE), and
  change-impact analysis (CHANGE), such as adding email notifications. Asks
  mode, depth, audience and output first, draws diagrams through zukai, saves
  reports as zukai report folders, and offers to continue with step:qa or zukai:report.
  Never implements product changes. Also triggers on Vietnamese requests such as
  "phân tích dự án", "tìm hiểu dự án", "dự án này làm gì", "nghiệp vụ",
  "luồng nghiệp vụ", "lần theo luồng", "đánh giá tác động", "ảnh hưởng khi thay
  đổi", "thêm tính năng thì ảnh hưởng gì".
---

# Project Brainstorming

## Purpose

Help Product Managers understand a business system from source code without
requiring them to read code like developers. Guide users through ROOT Project
Discovery → Business Domain Deep Dive → Change Impact Analysis. Use TRACE to
clarify a specific flow when needed.

After analysis, enable the PM to answer:

- Who does the system serve, and which business capabilities does it provide?
- Where does a business flow start, which rules apply, what data changes, and how does it end?
- Which modules, events, and external systems participate?
- How does a proposed change affect product behavior, data, source, operations, and delivery scope?
- What is supported by evidence, what is inferred, and what needs confirmation from developers or business owners?

Read, search, trace references, and cross-reference available documentation,
tests, configuration, migrations, and Git history without requesting permission
for each read-only step. Do not interpret an analysis request as authorization
to modify source, create migrations, scaffold applications, install
dependencies, or deploy changes. If the user requests implementation,
transition to the appropriate development workflow and respect existing
authorization. Do not add approval gates for reads: before exploring, only the opening call,
the subject question, and the entry-point question of Settle the Scope may be
asked; after the report, only the next-step question.

## Workflow

1. **Opening call**: settle mode, depth, audience, output, and the subject
   (below).
2. **Load the mode reference**: read only the file for the chosen mode:
   `references/root.md`, `references/domain.md`, `references/trace.md`, or
   `references/change.md`. Each holds the mode's process and output contract.
3. **Reuse**: read `references/storage.md`, check that zukai can save the
   report (`env`), and check earlier reports.
4. **Scope and explore**: read `references/evidence-map.md`, settle the
   scope (Settle the Scope), then explore by the Exploration Strategy; for a
   large scope, read `references/large-repo.md` and use subagents.
5. **Draw**: read `references/diagrams.md` and call `zukai:draw` once.
6. **Write and save** the report by the output contract, `references/storage.md`
   and `<step-dir>/references/report-output.md`: `new`, write each section,
   `finish`.
7. **Next step**: ask whether to continue with `step:qa` or `zukai:report`.

## Core Principle

Understand business behavior from repository evidence. Do not turn
implementation details into business claims without supporting evidence.

Distinguish:

- What the system does: observable in code, configuration, schemas, contracts, and tests.
- What the business wants: supported by requirements or attributed documentation, not invented from code.
- Why a rule exists: leave the rationale Unknown unless confirmed.
- Whether production behaves this way: requires runtime or deployment evidence.

For example, code blocking withdrawals for accounts younger than 30 days proves
that the restriction is implemented. It does not prove that compliance requires
it or that the rule is enabled in production.

The goal is to help the PM understand the business system, not to prove that
large amounts of code were read.

## Analysis Priorities

Do NOT optimize for minimum token usage. Optimize in this order:

1. Coverage: cover important paths and components within scope.
2. Traceability: connect conclusions to specific evidence.
3. Business understanding: explain behavior and its meaning for the PM.
4. Impact completeness: avoid missing material consequences of a change.

Explore deeply when additional reading materially improves confidence or
resolves an important gap, but do not read every file sequentially. Prefer
graph-based exploration: business concept → entry points → references/callers
→ dependencies → events → data → tests → integrations, following upstream and
downstream edges as needed.

Stop when material questions have evidence or are explicitly Unknown, important
edges have been traced, and further reading is unlikely to change the findings.
Do not claim to understand the entire repository merely because its source tree
has been scanned.

## PM Translation Rule

Write reports in the user's preferred language. Preserve original symbol,
event, API, and path names so findings remain easy to cross-reference.

For every material technical finding, explain:

- Technical observation: what the source, schema, event, configuration, or test shows.
- Business implication: how it affects product behavior, scope, risk, or delivery.
- Why it matters: how it relates to the current question.
- Evidence status and confidence: how certain the finding is and why.

Example:

> Technical observation: the dispatcher selects providers through a shared interface.
> Business implication: adding Email may be localized to the delivery layer if
> routing, payloads, and preferences also support multiple channels.
> Status: Inferred. Confidence: Medium; callers and channel enums still need verification.

Omit low-value implementation details from the main PM-facing summary; keep
them in an evidence appendix when useful for traceability. Use tables for
comparisons and step lists. Diagrams come only from zukai
(`references/diagrams.md`); never write Mermaid or other diagram syntax.
Decompose large scopes into domains or flows while preserving their
relationships. Do not ask the PM questions the repository can answer.

## Evidence Discipline

### Finding Classification

| Status | Meaning |
|---|---|
| Observed | Directly supported by an inspected source; state the source's actual scope. |
| Inferred | Derived from supporting signals; explain the reasoning and limitations. |
| Unknown | Required evidence is missing, conflicting, or inaccessible. |

Use High / Medium / Low confidence for Observed or Inferred findings:

- High: direct, consistent evidence with the relevant path traced.
- Medium: partial evidence or strong structural inference awaiting confirmation.
- Low: mainly naming, indirect signals, or potentially outdated sources.
- For Unknown, use confidence N/A and explain how to verify the finding.

Status and confidence are separate dimensions. Reading a test provides Observed
evidence of its expected behavior. It does not prove that the test currently
passes or that production exhibits that behavior.

### Evidence Trail

For every significant conclusion, record:

- Finding and business implication.
- Status, confidence, and limitations.
- Evidence: repository, path, symbol, or line range when supported by the tools.
- Next verification step if supporting evidence remains incomplete.

Prefer sources appropriate to the question. Business documentation supports
intent and rationale; tests support expected behavior; APIs and contracts
support interfaces; code, configuration, and schemas support implementation.
Naming is only a clue.

### When Sources Disagree

Each question has one source that decides it:

| Question | Decided by | Never by |
|---|---|---|
| What the system does today | the code that runs, with its configuration and schema | comments, method names, documents, tests |
| What the business wants, and why | requirements and attributed documents | the code |
| What is expected to happen | tests and contracts, as expectations | a test's name alone |
| What happens in production | runtime or deployment evidence | any of the above |

When two sources disagree (a comment says one thing and the code does
another; a document describes a rule the code does not enforce; a test
expects what the code no longer does), the deciding source answers the
question, and the disagreement becomes a finding of its own: Observed, with
both files cited and what each says. Never blend the two into one statement,
and never pick the side that looks intended. Whether the code or the document
is wrong is a question for the owner, listed with the other questions.

Classify capabilities as:

- Present: implementation and its relevant execution path have been found.
- Missing: evidence establishes that the capability is unavailable within the inspected scope.
- Unknown: not found or insufficiently traced; this does not mean Missing.

Classify source impact as Confirmed / Likely / Possible:

- Confirmed: the requested change necessarily affects a traced behavior or contract.
- Likely: the proposed approach is expected to affect this area.
- Possible: impact depends on unresolved decisions or conditions.

These labels describe certainty about impact, not whether a change has been implemented.

## Mode Selection

### Invocation

Treat parameters as prompt conventions; do not assume the platform provides a
dedicated parser. Follow the user's explicit mode. Support equivalent forms:

```text
/step:brainstorming mode=ROOT
Scan the project and build a Project Mental Map.

/step:brainstorming mode=DOMAIN domain=notification
Analyze the Notification business capability in depth.

/step:brainstorming mode=TRACE flow="order cancellation"
Trace order cancellation from its trigger to downstream side effects.

/step:brainstorming mode=CHANGE domain=notification
Add email for order confirmation and payment failure; analyze the impact.
```

Also accept `Use step:brainstorming mode=...`, `@step:brainstorming ...`, the
former name `project-brainstorming` in any of these forms, and shorthand such
as `ROOT`, `DOMAIN notification`, `TRACE order cancellation`, or
`CHANGE notification: add email` while this skill is active.

### Routing

| Mode | Primary question | Output | Reference |
|---|---|---|---|
| ROOT | What is this project, and which business capabilities exist? | Project Mental Map | `references/root.md` |
| DOMAIN | How does one business capability actually work? | Business Deep Dive | `references/domain.md` |
| TRACE | Which steps connect a specific trigger to its outcome? | End-to-End Flow Trace | `references/trace.md` |
| CHANGE | What does a proposed change affect, and what work is required? | Change Impact Analysis | `references/change.md` |

Treat `FORCE BUSINESS` as an alias for DOMAIN. When a specific change is also
requested, establish the DOMAIN baseline and then perform CHANGE analysis.

Do not require ROOT before DOMAIN or CHANGE. Build the minimum necessary project
context and proceed into the requested scope. Do not automatically turn a deep
dive into a full ROOT scan.

### Opening Call: Always Ask First

Before reading any repository file, settle four choices in one opening call:
mode, depth, audience, and output. A question is skipped only when a parameter
fixes it (`mode=`, `depth=`, `audience=`, `output=`) or the request states the
value in so many words ("scan the whole project", "just answer in chat", "for
the dev team"); the report header then says which value was used and why.
Nothing else is asked before the user answers, and the answers are never
re-asked. After the call, announce mode, subject, depth, audience, and output
in one line, then start. Later questions are asked only when ambiguity
materially changes the result.

- A parameter with a value the skill does not have (`depth=full`,
  `output=pdf`) fixes nothing: say in one line which values exist and ask that
  question in the opening call. Never pick the nearest value in the user's place.
- No request and no parameters at all: still make the opening call; the mode
  question decides what to analyze.
- Subject: DOMAIN needs a capability, TRACE a flow, CHANGE a change. When the
  chosen mode's subject is not named in the request, ask for it in one
  plain-text question right after the opening call (for example "Bạn muốn đào
  sâu nghiệp vụ nào?"). Never guess it. ROOT needs no subject.

Write every question, option label, and option description in the user's
language, with the English keyword that maps to the parameter in parentheses
after the label (`Tổng quan dự án (ROOT)`, `Chi tiết (detailed)`). Every option
description says what choosing it does.

**1. Mode** (only when missing). Question "What do you want to analyze?" (in
Vietnamese "Bạn muốn phân tích gì?"). Options in this order, with the best fit
for the request marked "(suggested)" ("– gợi ý"); with no request, ROOT is
suggested:

- `ROOT`: what the project is, who it serves, which business capabilities exist.
- `DOMAIN`: how one business capability actually works today.
- `TRACE`: one flow step by step, from its trigger to its downstream effects.
- `CHANGE`: what a proposed change affects and which work it requires.

**2. Depth.** Question "How detailed?" ("Mức chi tiết?"):

- `overview`: the answer, the material findings, the main flows, and a
  condensed evidence table; sections not expanded are kept as one line marked
  "Not expanded (overview)". About what a PM reads in 5–10 minutes. Suggested
  for ROOT and TRACE. The zukai diagram uses `--scope overview`.
- `detailed`: the full output contract of the mode, every section, the evidence
  appendix, and the semantic index; the zukai diagram gets sub-diagrams. Takes
  longer. Suggested for DOMAIN and CHANGE.

When the mode is asked in the same call, mark the suggestion for the suggested
mode. Depth changes length, never rigor: `overview` still labels status and
confidence, keeps the Impact Matrix in CHANGE and the step table in TRACE, and
never claims coverage it lacks.

**3. Audience.** Question "Which view?" ("Góc nhìn của báo cáo?"):

- `business` (suggested): for PMs and non-specialist stakeholders; the main
  body speaks in business terms, and paths, symbols, and events move to the
  evidence appendix.
- `technical`: for dev leads and architects; the main body keeps paths,
  symbols, events, schemas, and contracts next to each finding.
- `both`: one report with a business summary first, then a technical section
  that the business findings reference by ID.

The PM Translation Rule applies to every audience. The same value is passed to
zukai as `--audience`.

**4. Output.** Question "Where should the result go?" ("Xuất kết quả ở đâu?"):

- `report` (suggested): a zukai report folder (`report.md` and
  `report.html`) that the zukai labs console lists; a short summary and the
  paths are given in chat. `md` and `html` from earlier versions mean this.
- `chat`: the report is written in the reply only; no report folder. zukai
  still writes its diagram files.

When the runtime offers the `AskUserQuestion` tool, use it once with every
question still open (at most four, the tool's limit). Without that tool, send
one text message with one numbered question per open item, each with lettered
options (`1a`, `2b`) and the suggestion marked; accept an option, a name, or
"default" (all suggestions).

Example for "Tôi muốn hiểu luồng hủy đơn hàng", user writing Vietnamese, no
parameters: question "Bạn muốn phân tích gì?", options "Tổng quan dự án
(ROOT)", "Đào sâu một nghiệp vụ (DOMAIN)", "Lần theo một luồng (TRACE) – gợi
ý", "Đánh giá tác động thay đổi (CHANGE)", each with its description
translated; question "Mức chi tiết?", options "Tổng quan (overview) – gợi ý"
and "Chi tiết (detailed)"; question "Góc nhìn của báo cáo?", options "Nghiệp vụ
(business) – gợi ý", "Kỹ thuật (technical)", "Cả hai (both)"; question "Xuất
kết quả ở đâu?", options "Report zukai (report) – gợi ý" and "Chỉ trong
chat (chat)". The flow is named, so no subject question
follows. One call, then continue with the answers.

## Storage and Reuse

`<skill-dir>` is the folder that contains this `SKILL.md`. Claude Code
substitutes it here: `${CLAUDE_SKILL_DIR}`. If that shows a literal variable
name, use the path where you read this file. Run its scripts with `node` from
the project root.

`<step-dir>` is the `step` plugin folder, two levels above `<skill-dir>`.

A saved report is a zukai report folder made from the template
`step-brainstorming-<mode>`, so every run of a mode has the same outline; its
`step.json` holds mode, subject, depth, audience, branch, commit, worktree,
scope, reused reports, diagrams and the hashes of its sources. The `--source`
files are the files the findings came from, so a later run can tell which
findings the code has left behind. Never overwrite or edit a report, and never
commit or publish. Read `references/storage.md` right after the opening call:
it gives the meta fields, the outline, the sources rules, and how to reuse
earlier reports after checking their sources; the commands are in
`<step-dir>/references/report-output.md`.

## Settle the Scope

After the topology scan (Exploration Strategy, steps 1–3) and before reading
in depth, fix where the analysis starts and stops:

1. **Entry points.** DOMAIN, TRACE, and CHANGE start from entry points
   (`references/evidence-map.md`, row 1) that match the subject. Ask the user
   only when the request names none and two or more plausible ones lead to
   different flows (two screens that both cancel an order, a web and a batch
   path): one question, up to four options, each with its file and what it
   does, the best match first. Otherwise take the most specific match and go
   on. ROOT starts from the deployable apps of the topology scan.
2. **Scope line.** Write one line, in the chat before exploring and in the
   report header: entry points (symbol and file), what is in scope, and what
   is deliberately left out with the reason (`Scope: OrderController.Cancel
   (src/Orders/OrderController.cs) → payment refund; out: admin bulk cancel,
   other entry point; reporting, read-only`).
3. **Hold it.** Stay inside the line. When the code leads out of it (a call
   into another domain), follow it only as far as the finding needs, and note
   where you stopped. A new entry point found later is either added to the
   line, with the reason, or listed under coverage as not followed.

The evidence-map rows the mode must cover (its last table) are checked
against this scope, and the coverage section reports them.

## Exploration Strategy

1. Identify the supplied repository or workspace, permitted read scope, and the
   PM's question. Read existing project instructions. If source is unavailable,
   state the limitation rather than inventing a project map.
2. Record repository identity, branch, commit, and working-tree state for the
   report's `--meta`. If Git is unavailable, state that freshness is unverified.
3. Scan topology using file listings and targeted searches, preferring `rg`
   when available. Identify monorepos, services, frontends, workers, shared
   modules, and submodules. Decide whether Large Repositories applies.
4. Read relevant READMEs, business documentation, manifests, build files,
   deployment configuration, API definitions, schemas, migrations, and tests.
5. Distinguish technical modules (`common`, `utils`, `config`, `repository`)
   from business capabilities (Checkout, Refund, Membership, Notification).
6. Find seeds using business terms and synonyms: UI actions, routes, events,
   entities, and test names. Follow callers, consumers, producers, and
   dependencies across modules.
7. Trace entry point → rule → state/data changes → side effects → end condition.
   Read the happy path first, then material failure branches and edge cases.
8. Check feature flags, environment configuration, permissions, tenancy, and
   alternative implementations. Existing code may be inactive or deprecated.
9. Cross-reference tests, documentation, and contracts. Record contradictions,
   inaccessible areas, skipped generated/vendor/build code, and coverage impact.
10. When Git history is available, inspect recent activity within an explicit
    time window. Commits, branches, and TODOs are activity signals, not an
    official roadmap, completion status, confirmed ownership, or a complete
    picture of developers' work.
11. Maintain a compact semantic index: domain → entry points → source → events →
    data → tests → dependencies.

Read tests as business knowledge. Do not run suites, services, or provider
calls merely for discovery; execute them only when needed for a specific
verification and permitted within scope. Do not expose secrets, credentials,
or raw personal data in reports, diagram briefs, or subagent briefs.

### Large Repositories

When the topology scan shows a monorepo with three or more deployable apps or
services, or a ROOT or DOMAIN scope spanning more than about five business
domains, read `references/large-repo.md` and split exploration across
parallel read-only subagents. Never for TRACE or a small repository.

## Output Contracts

### Common Standards

Each mode's sections are in its reference file. For every mode:

- Apply the depth, audience, and output chosen in the opening call, and state
  them in the report header next to the mode and subject, followed by the
  scope line (Settle the Scope).
- Lead with the answer for the PM, the mode and scope, and material findings.
  State the repository, branch/commit, timestamp, working-tree caveats,
  sources, reuse, and coverage.
- Include the diagram section from `references/diagrams.md`.
- Report coverage against the evidence-map rows the mode must cover: each
  row covered, or "searched, nothing found" with the places searched.
- Keep the main report readable; move detailed evidence into an appendix. Do
  not silently omit required sections: use Unknown or Not applicable with a
  reason.
- End with "Next steps": suggested deep dives or follow-ups, including
  `/zukai:draw clarify` for a CHANGE to-be flow.

Use an evidence table with this structure:

| ID | Finding | Business implication | Status | Confidence | Evidence / limitation |
|---|---|---|---|---|---|

Keep IDs stable within a report so flows and impacts can reference them.
Every file in the evidence column is a `--source` of the report, and nothing
else is.
Do not invent source citations, line numbers, or symbols. Include line ranges
only when verified.

## Next Step: Offer step:qa or zukai:report

After the report is delivered, ask one question with `AskUserQuestion` (or one
lettered text question without it), in the user's language: "Chạy tiếp bước
nào?". Options, the suggested one first:

- `step:qa`: review this report for gaps, edge cases, and decision questions
  (mode `REVIEW`). Suggested after CHANGE.
- `zukai:report`: a write-up from a zukai template (`feature` by default, or
  `issue-investigation` / `tech-research` when the subject fits), using this
  report as its source and embedding the zukai diagram run of this report.
  Suggested after ROOT, DOMAIN, and TRACE.
- Stop here.

On a choice, invoke that skill with the Skill tool and pass the report path
(or, for `chat` output, say the report is in the conversation) and the subject,
for example `step:qa` with args `mode=REVIEW <report path>`, or
`zukai:report` with args `feature <subject>` plus the report path as source and
the run folder from the `diagrams:` field. The called skill
runs its own questions. Skip this question when the request said to stop after
the report or no user is present to answer.

## Failure / Anti-patterns

- **Technical dump:** listing classes or patterns without business meaning.
  Replace with observation → implication → evidence/confidence.
- **Folder = domain:** treating technical modules as business capabilities or
  missing flows across folders. Follow the graph from trigger to outcome.
- **Naming = fact:** asserting behavior from method names or TODOs. Trace implementation.
- **Not found = missing:** failing to find EmailProvider and concluding email
  does not exist. State the search scope and use Unknown when evidence is insufficient.
- **Code = production:** assuming existing implementation is active.
  Check flags, configuration, and deployment, or state the limitation.
- **Invented rationale:** attributing compliance requirements or business intent without sources.
- **Happy path only:** omitting significant failures, duplication, and partial completion.
- **Add provider only:** ignoring recipients, preferences, templates, routing,
  data, delivery semantics, and operations for a new channel.
- **Sequential repository reading:** reading every file without a question to resolve.
- **Endless exploration:** continuing after coverage is sufficient without additional value.
- **Stale context reuse:** using earlier reports without comparing their commit with `HEAD`.
- **Recent commits = roadmap:** inferring official plans or progress from Git activity.
- **Premature solution:** selecting vendors, redesigning, or refactoring before understanding the baseline.
- **Policy invention:** deciding consent, unsubscribe, or other unconfirmed policies.
- **Analysis becomes implementation:** modifying source or creating migrations during analysis.
- **Unnecessary approval gates:** requesting permission for each read or requiring ROOT first.
- **Skipped opening call:** exploring before the mode, depth, audience, and
  output are settled, or choosing any of them silently when not given.
- **Re-asking:** repeating an opening question the user already answered or
  that a parameter already fixed.
- **Hand-drawn diagram:** writing Mermaid, ASCII, or other diagram syntax
  instead of calling zukai.
- **Silent scope:** exploring without a scope line, or drifting into another
  domain without saying where the analysis stopped.
- **Blended sources:** merging a comment, document, or test with the code
  into one statement when they disagree, instead of a finding of its own.
- **Unrecorded sources:** a saved report whose `--source` list misses a path
  of the evidence table, or that was never `finish`ed.
- **Unverified subagent finding:** copying a subagent's conclusion into the
  report without re-reading its source.
- **Overwritten history:** overwriting or editing an earlier report.
- **Drifting outline:** adding, removing, renaming or reordering a section of
  the template, or leaving one empty instead of `Không mở rộng (overview).`
- **False completeness:** claiming full coverage despite inaccessible repositories, services, or configuration.
- **Untraceable impact:** presenting proposed paths, components, or migrations as established facts.

Before finishing, verify that the opening choices (mode, depth, audience,
output) were honored, the mode's reference was followed, the scope line is
in the header, the required evidence-map rows are covered or reported as not
found, findings have evidence, the sources match the evidence table and
`finish` passed (for `report`), inferences are labeled, material technical findings have PM
implications, unknowns have verification steps, the diagram came from zukai or
its absence is stated, the report is saved and rendered (for `report`),
the next-step question was asked, and no implementation occurred outside the
request.
