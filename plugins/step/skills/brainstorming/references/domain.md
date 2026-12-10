# DOMAIN — Business Deep Dive / FORCE BUSINESS

Primary question: how does one business capability actually work?
Output: Business Deep Dive. `FORCE BUSINESS` is an alias for this mode.

## Process

1. Define capability boundaries, actors, and out-of-scope areas.
2. Identify supported business purposes and use cases; leave rationale Unknown
   when necessary.
3. Build a trigger map: UI, API, event, cron, manual action, upstream source,
   and recipients.
4. Establish the current capability baseline using Present / Missing / Unknown.
5. Trace flows and rules: eligibility, permissions, preferences, routing,
   validation, timing, limits, and completion conditions.
6. Map entities, state transitions, data ownership, and read/write boundaries.
7. Map source implementation at the level needed to explain behavior; avoid class dumps.
8. Inspect dependencies, providers, payloads, contracts, templates, and locales.
9. Trace failures, retries, timeouts, fallback, idempotency, duplicate prevention,
   delivery status, audit, and monitoring. Do not assume every domain requires them.
10. Cross-reference tests and configuration; separate implemented behavior from
    verified production behavior.
11. Summarize constraints, gaps, risks, unknowns, and questions the PM should ask developers.

## Output contract

1. Purpose, boundaries, actors, and use cases.
2. What exists today: a capability table using Present / Missing / Unknown.
3. Trigger map and current business flows, with the link to the zukai diagram
   (references/diagrams.md).
4. Business rules, entities, states, and data ownership.
5. Technical flow/source map with business implications.
6. Dependencies, events, integrations, and contracts.
7. Failure/retry/duplicate behavior and operational constraints where relevant.
8. Gaps, risks, unknown business rationale, and confidence.
9. Questions the PM should ask developers, prioritized by their effect on decisions.
10. Domain index and evidence appendix.

`overview` keeps 1, 2, 3, 4, 8, 9 and a condensed evidence table; the rest
become one line each marked "Not expanded (overview)".
