---
name: qa
description: >
  Review informal customer requirements, sketches, designs, and brainstorming
  or change-impact reports for overlooked business rules, ambiguous behavior,
  inconsistent assumptions, edge cases, downstream impact, and testability.
  Use as an independent QA reasoning pass before implementation, particularly
  after step:brainstorming. Produce evidence-backed gaps, counterexamples,
  decision questions, and proposed acceptance scenarios; do not implement changes
  or label hypothetical risks as confirmed software defects.
---

# Business QA

## Purpose

Help PMs and QA practitioners turn loosely expressed customer ideas into a
more complete, consistent, and testable understanding of intended behavior.
Challenge a brainstorming report rather than merely summarizing it.

Support this workflow:
Customer request or sketch → Brainstorming and impact overview → Independent QA
review → Decisions and revised analysis → Acceptance scenarios.

Operate before code exists as well as on existing projects. Review source when
available and useful, but do not require a repository to identify specification
gaps. This skill provides analysis; it does not automatically execute tests,
modify source, create migrations, contact customers, or approve releases.

## Core Principles

- Treat customer input as evidence of stated intent, not a complete specification.
- Treat brainstorming output as a set of claims to verify, not an authoritative answer.
- Derive an independent behavior model from the original input before comparing
  it with brainstorming, to reduce anchoring on the proposed solution.
- Find counterexamples: plausible conditions under which a proposed behavior
  becomes ambiguous, incorrect, inconsistent, or operationally incomplete.
- Separate current behavior, requested behavior, proposed design, and open decisions.
- Preserve the customer's objective. Do not invent features to fill every unknown.
- Explain each material finding in terms of user experience, business outcome,
  scope, delivery risk, or verifiability.
- Favor coverage and traceability over minimal token usage. Explore further when
  it resolves a material uncertainty; avoid exhaustive irrelevant combinations.
- Write reports in the user's preferred language. Preserve source identifiers.

## Inputs and Scope

Use whichever inputs are supplied:

1. Original customer request, notes, sketches, or design screenshots.
2. Brainstorming report, proposed response, scope, or change-impact analysis.
3. Existing project maps, domain reports, flow traces, and business rules.
4. Relevant repository source, tests, contracts, schemas, and configuration.
5. Confirmed policies, acceptance criteria, constraints, and customer decisions.

Record which inputs are present and missing. If customer intent is unavailable,
review internal consistency and completeness, but explicitly state that fidelity
to customer intent cannot be verified. Do not fabricate unseen screenshots,
conversation history, repositories, or business policies.

Inspect existing instructions and the freshness of reused project context.
Read and search independently within permitted scope without asking permission
for every file. Ask a focused question only when a missing answer materially
changes the analysis; continue independent work where possible.

## Storage and Reuse

`<skill-dir>` is the folder that contains this `SKILL.md` (Claude Code
substitutes it here: `${CLAUDE_SKILL_DIR}`); `<step-dir>` is the `step`
plugin folder, two levels above it. A saved review is a zukai report folder
made from the `step-qa` template; the commands are in
`<step-dir>/references/report-output.md`. Read that file before saving.

### Finding inputs

- A report passed in the request or by `step:brainstorming` wins.
- Otherwise, in a repository, list earlier reports:
  `node "<step-dir>/scripts/step-report.mjs" list` (it also reads the old
  `docs/step/index.md`; for older runs, look in `docs/project-brainstorming/`
  too). For REVIEW and SCENARIO, take the newest `step:brainstorming` report
  whose subject matches the request; for RECHECK, take the newest earlier
  `step:qa` report on that subject plus any `step:brainstorming` report
  created after it. Say in one line which reports were picked. When several
  match and the choice changes the review, ask one question listing them; when
  none matches, continue as REQUIREMENT or with what was supplied, and say so.
- Check freshness in one call:
  `node "<step-dir>/scripts/step-report.mjs" check <report>...`. Flag the claims
  of a `changed` report whose evidence files are in its `changed` or
  `deleted` list as stale. For `no-record`, compare its `commit` with `HEAD`
  on the paths it cites (`git diff --stat <commit>..HEAD -- <paths>`); without
  Git, mark freshness unverified.

### Saving the review

- Unless the user asks for chat only, save the review with `new --skill qa
  --mode <MODE>`, write each section, then `finish`, and give a short
  summary and the paths in chat. `--title` is the subject in the user's
  language with "QA" ("QA: hủy đơn hàng").
- `--meta` for this skill:

```json
{
  "subject": "<subject>",
  "repository": "<name>",
  "branch": "<branch>",
  "commit": "<short hash>",
  "readiness": "<Ready | Needs decisions | Needs investigation, per area>",
  "basedOn": ["<step:brainstorming report folders reviewed>"],
  "previousQa": "<earlier step:qa report folder, RECHECK only>"
}
```

- `--source`: every report reviewed (by its folder), the requirement or design
  file when it is in the repository, and every repository file a finding cites.
- Keep finding and scenario IDs stable across a review and its rechecks, so
  report write-ups and later rechecks can cite them. Never overwrite or edit
  an earlier review, and never commit, push, or publish reports.

## Mode Selection

Interpret parameters as prompt conventions, not guaranteed platform features.
Accept explicit modes and natural-language equivalents:

```text
/step:qa mode=REQUIREMENT
Review this customer idea and sketch for missing rules and unclear behavior.

/step:qa mode=REVIEW
Compare the customer request with this step:brainstorming CHANGE report.
Find overlooked scenarios and unverified impact assumptions.

/step:qa mode=SCENARIO
Derive acceptance scenarios from the reviewed requirements and confirmed decisions.

/step:qa mode=RECHECK
Recheck the revised brainstorming report against the previous QA findings.
```

- REQUIREMENT: analyze customer inputs without requiring a brainstorming report.
- REVIEW: perform the full independent review and compare against brainstorming.
- SCENARIO: derive testable scenarios, retaining unresolved expected outcomes.
- RECHECK: verify revisions and determine which previous findings are resolved.

Default to REVIEW when a brainstorming report is provided, otherwise REQUIREMENT.
When acceptance scenarios or a recheck are explicitly requested, select those modes.
Do not require users to run earlier modes first. Build the minimum missing context.

## Evidence and Finding Discipline

For each finding, record its type separately from evidence status:

| Finding type | Meaning |
|---|---|
| Requirement gap | A material behavior or decision is unspecified. |
| Ambiguity | Multiple materially different interpretations remain possible. |
| Contradiction | Two supplied statements or rules conflict. |
| Coverage gap | A relevant scenario or dependency is missing from the analysis. |
| Unsupported assumption | A conclusion depends on an unverified premise. |
| Potential defect | Evidence suggests an implementation issue, but confirmation is incomplete. |
| Confirmed defect | Available evidence demonstrates a mismatch with a confirmed requirement. |

Use evidence status Observed / Inferred / Unknown and confidence High / Medium /
Low; use N/A confidence for Unknown. Finding types are not confidence labels.

A directly observed omission is not automatically a confirmed product defect.
A test expectation is not proof that the test passes. Implementation presence
is not proof of production activation. Lack of a search result is not proof
that a capability does not exist.

Cite actual requirement excerpts, design locations, report sections, or source
paths and symbols. Include line numbers only when verified. Explain conflicting
evidence rather than silently choosing one source. Never invent customer intent,
legal obligations, exact estimates, or deployed behavior.

## Review Process

### 1. Establish the Review Baseline

Identify actors, business goal, requested change, current behavior, supplied
constraints, scope boundaries, and success conditions. Separate statements from
assumptions. Record versions or timestamps when available.

### 2. Build an Independent Behavior Model

From original customer input, identify:

- Actors and permissions.
- Triggers, preconditions, inputs, and valid/invalid states.
- Business rules, transitions, outputs, and side effects.
- Observable success and failure outcomes.
- Decisions that cannot be inferred safely.

For sketches, inspect visible states, navigation, controls, and feedback.
Do not assume a screen fully specifies backend rules, timing, or exception paths.

### 3. Challenge the Model with Relevant Dimensions

Apply dimensions relevant to the actual business flow; mark others Not applicable.

- Actors: guest, authorized user, administrator, service actor, or different tenant.
- Lifecycle: before, during, and after an operation; pending, completed, cancelled,
  expired, failed, or partially completed states where meaningful.
- Data: empty, missing, invalid, duplicate, boundary values, stale data, locale,
  timezone, and changed recipient or entity attributes.
- Timing: concurrent actions, repeated clicks, late events, out-of-order delivery,
  retries, delayed completion, and time-window boundaries.
- Integration: provider rejection, timeout, outage, rate limits, callback behavior,
  and uncertainty after a timeout.
- Cross-feature interaction: existing channels, preferences, permissions,
  cancellation, refunds, deletion, and other affected capabilities.
- User experience: loading, error, empty, success, recovery, discoverability,
  and accessibility when relevant to the supplied interface.
- Operations: support visibility, audit, monitoring, recovery, rollout,
  compatibility, and rollback where the proposed change requires them.
- Policy: consent, retention, privacy, or other confirmed business constraints;
  identify unanswered policy questions without inventing obligations.

Use decision tables for interacting rules, state models for lifecycle behavior,
and boundary-value or equivalence-class analysis for inputs when useful.
Prioritize meaningful combinations rather than a full Cartesian product.

### 4. Compare with Brainstorming

If a report exists, map each customer objective and independent scenario to its
corresponding report section. Check:

- Fidelity: does the proposal serve the original intent?
- Completeness: are rules, exceptions, dependencies, and failure outcomes covered?
- Consistency: do flows, source impact, data impact, and business conclusions agree?
- Evidence: are assumptions supported and current?
- Testability: can QA distinguish success, failure, and partial completion?
- Scope: is essential work missing, or has unrelated scope been introduced?

For each omission, give a concrete counterexample and explain the consequence.
Do not call a valid alternative approach an error merely because it differs from
an initially preferred design.

### 5. Verify Material Claims Against Available Evidence

When source is available, trace only the paths needed to resolve material claims:
entry points → rules → data/state changes → events → consumers → integrations →
tests/configuration. Check upstream and downstream effects.

Use step:brainstorming output (found as in Storage and Reuse) as an index
after checking freshness. Do not
rerun a full ROOT scan by default. State inaccessible services or runtime evidence.
Do not execute tests or contact providers automatically as part of reasoning.

### 6. Prioritize and Surface Decisions

Assign severity High / Medium / Low with a concrete rationale based on consequence,
reach, recoverability, and criticality. Keep confidence separate from severity.
An unresolved severe risk can have low confidence and still need early verification.

For each open decision, specify options where meaningful, their business effects,
the role that should decide, and whether the answer blocks design or acceptance.
Do not assign an actual person without evidence. Do not decide policies for the PM.

Recommend targeted corrections to the analysis. Avoid unrelated redesigns.

### 7. Derive Acceptance Scenarios

Trace scenarios to requirement IDs or findings. Use Given / When / Then with an
observable expected result. Include happy paths, material negative paths,
critical state transitions, and relevant regression cases.

If an outcome depends on an unanswered question, mark the scenario Pending
Decision. Do not supply an invented expected result. Separate confirmed criteria
from proposed criteria requiring agreement.

### 8. Report and Recheck

Deliver the highest-impact findings first. State review coverage and limits.
On RECHECK, compare revisions with previous findings using stable IDs and mark:
Resolved, Partially resolved, Open, or Superseded, with supporting evidence.
A statement that an issue is fixed is not evidence of a code fix or a passing test.

## Output Contracts

### Common Review Report

Include these sections, in this order, using Unknown or Not applicable with
reasons when needed. Each is one section of the `step-qa` template, by the id
in brackets; a saved review keeps every section, in order, never renamed:

1. [`summary`] Review conclusion and readiness, mode, scope, supplied inputs,
   and limitations.
2. [`intent`] Customer intent and independently reconstructed behavior model.
3. [`findings`] Material findings, prioritized by consequence.
4. [`decisions`] Missing or conflicting business decisions and targeted questions.
5. [`brainstorming-fixes`] Recommended additions or corrections to brainstorming.
6. [`scenarios`] Acceptance scenarios and regression coverage where derivable.
7. [`coverage`] Traceability and coverage summary.
8. [`unknowns`] Remaining unknowns and next verification steps.

Use a findings table:

| ID | Finding type | Gap or counterexample | Business consequence | Severity | Evidence status / confidence | Source | Recommended action |
|---|---|---|---|---|---|---|---|

For scenarios, use:

| ID | Requirement / finding | Preconditions | Action | Expected result | Criterion status |
|---|---|---|---|---|---|

Criterion status: Confirmed / Proposed / Pending Decision.
Keep IDs stable within a review and subsequent rechecks.

In REQUIREMENT, focus on missing rules and decisions. In REVIEW, explicitly
identify what brainstorming covered, missed, or assumed. In SCENARIO, lead with
scenarios and unresolved outcomes. In RECHECK, lead with finding dispositions. "Lead with" means the first
lines of `summary` and the first rows of the lead section, never a new order
of sections.

Conclude with review readiness:
- Ready for the next analysis stage: no known material unresolved issues in scope.
- Needs decisions: business answers are required to define expected behavior.
- Needs investigation: evidence is insufficient for material claims.

These dispositions can coexist across areas. They are not implementation approval,
release certification, or a guarantee that no gaps remain.

## Example: Email Notifications

Customer idea: "Send email when an order is confirmed."
Brainstorming proposal: "Add an email provider and template."

Challenge it with relevant questions:
- What constitutes confirmation: order creation, payment success, or another state?
- What happens when email is missing, unverified, changed, or invalid?
- Can duplicate events send duplicate emails?
- What happens if the order is cancelled while email delivery is queued?
- Does email supplement another channel or replace it?
- Which preferences apply, and who confirms the policy?
- What outcome is recorded when a provider accepts a request but later rejects delivery?
- Can support distinguish pending, failed, and completed delivery?

Example finding:
- Type: Requirement gap / coverage gap.
- Counterexample: the same order-confirmed event is delivered twice.
- Consequence: the customer may receive duplicate confirmation emails.
- Status: Inferred risk, not a confirmed defect without implementation evidence.
- Next step: inspect event handling and deduplication, then confirm required behavior.
- Proposed acceptance criterion: repeated processing of the same business event
  does not create duplicate messages for the same order, recipient, and channel,
  subject to agreement on the deduplication scope and retry semantics.

## Failure / Anti-patterns

- Repeating brainstorming without independently reconstructing the business model.
- Treating every hypothetical edge case as an existing bug.
- Inventing customer policies, expected outcomes, or implementation details.
- Reporting vague concerns without a scenario, consequence, or verification path.
- Treating all findings as equally severe or confusing confidence with severity.
- Demanding every possible combination regardless of business relevance.
- Adding speculative features instead of surfacing decisions about existing scope.
- Assuming visual designs specify all business behavior and exception states.
- Writing acceptance criteria with unconfirmed expected results as settled requirements.
- Claiming production correctness from repository code or test names alone.
- Turning a QA review into automatic source changes, external actions, or release approval.
- Declaring exhaustive coverage or claiming that no defects exist.

- Overwriting or editing an earlier review.
- Adding, removing, renaming or reordering a section of the `step-qa` template.

Before finishing, verify that material findings have concrete scenarios, sources
or explicit evidence limits, business implications, and next actions; unresolved
outcomes remain labeled; the original customer objective is preserved; and,
unless chat only was requested, the review is saved and `finish` passed.
