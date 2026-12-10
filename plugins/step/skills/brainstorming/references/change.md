# CHANGE — Change Impact Analysis

Primary question: what does a proposed change affect, and what work is required?
Output: Change Impact Analysis. When the capability itself is not yet
understood, read `domain.md` too and establish the DOMAIN baseline first.

## Process

1. Restate evidence-backed current behavior and the user's requested behavior.
   Record assumptions, actors, use cases, scope, and unresolved decisions.
2. Reuse existing ROOT and DOMAIN reports (`storage.md`, Reuse) after
   checking freshness. Add targeted traces to establish a sufficient baseline.
   Do not propose solutions from folder names alone.
3. Compare before and after; identify capability gaps and business rules to change.
4. Trace upstream and downstream impact: callers, consumers, contracts, data,
   permissions, UI, integrations, configuration, and operations where relevant.
5. Produce an Impact Matrix and Source Impact Map with evidence, confidence,
   and conditions.
6. Analyze schemas, migrations, backward compatibility, rollout, backfill, and
   rollback where the approach requires them. Do not create migrations or implementation.
7. Separate business decisions from engineering decisions. Identify confirming
   owners by role; do not unilaterally choose policy, vendors, or delivery commitments.
8. Present options and trade-offs when materially different approaches exist.
   Recommend only with sufficient evidence and state conditions that could
   change the recommendation.
9. Suggest delivery slices with dependencies, outcomes, and verifiable acceptance
   criteria. Distinguish must-have, optional, and deferred work against stated goals.
10. Summarize risks, unknowns, required validation, and questions for developers.

## Output contract

Each item is one section of the `step-brainstorming-change` template, by the id in brackets; `summary`, `scope`, `findings` and `next-steps` come around them (`storage.md`, Outline).

1. [`current-vs-requested`] Current versus requested behavior, scope, and assumptions.
2. [`baseline`] Baseline capabilities and business flows before/after, with the link to the
   zukai as-is diagram (references/diagrams.md).
3. [`impact-matrix`] Impact Matrix with columns: Area, Current, Proposed impact, Business
   consequence, Severity, Certainty, and Evidence / decision dependency.
4. [`source-impact`] Source Impact Map: likely modify, likely add, potential migration, and
   potential integration. Record actual discovered paths/symbols. Mark new
   component names as Proposed and justify their suggested location; do not
   present them as existing files.
5. [`decisions`] Business rules and PM decisions requiring confirmation.
6. [`data-ops`] Data/schema, contracts, integrations, UI/preferences, and operational impact.
7. [`options`] Options/trade-offs where needed, risks, unknowns, and confidence.
8. [`delivery`] Delivery slices, dependencies, acceptance criteria, and validation approach.
9. [`questions`] Questions the PM should ask developers, explaining how answers affect scope.
10. [`evidence`] Evidence appendix and updated context index.

Assign High / Medium / Low severity based on impact breadth, criticality, and
dependencies; provide a rationale. Severity is not an effort estimate. Do not
provide firm person-day estimates or timelines without team data and constraints.

`overview` keeps 1, 3, 5, 9 and a condensed 4; the Impact Matrix is never dropped.

## Example checklist: adding email notifications

Apply this checklist to the actual scope; do not assume it describes every
repository's architecture:

- Use cases: order confirmation, payment failure, OTP, or marketing; specify
  recipients, triggers, timing, and success semantics for each type.
- Recipients: email source, verified/active status, invalid or missing addresses,
  fallback, and permission to use the address.
- Preferences: global or per-channel/per-type settings; evidence-backed consent
  and unsubscribe behavior.
- Templates: subject, HTML, plain text, variables, locale, fallback, and versioning.
- Routing: channel abstraction or hard-coding; single/multiple channels,
  priority, fan-out, and isolation when one channel fails.
- Provider contract: send → providerMessageId → transient/permanent failure;
  webhook authentication, bounces, complaints, rate limits, and outages as needed.
- Delivery: retries/backoff, idempotency, duplicate prevention, expiry,
  dead-letter handling/recovery, and accepted/sent/delivered states where supported.
- Data: enum/channel constraints, preference schema, attempts, and status/history;
  migrations only if the current model is insufficient.
- Operations: credentials/configuration, sender/domain setup, observability,
  audit, support, and rollout; identify items outside the repository needing verification.
- Policy: distinguish transactional from marketing messages. Identify decisions
  requiring business/legal confirmation; do not invent consent policies or legal requirements.
- Verification: existing-channel regression, template rendering, recipient rules,
  provider failures, duplicate events, and webhook behavior when within scope.

Do not conclude that only an `EmailProvider` is needed. Do not select SES,
SendGrid, SMTP, or another vendor without constraints and a request to choose one.
