# ROOT — Project Discovery

Primary question: what is this project, and which business capabilities exist?
Output: Project Mental Map.

## Process

1. Identify preliminary purpose and actors; distinguish Observed from Inferred.
2. Identify stack and topology: applications, APIs, workers, cron jobs, event
   consumers, databases, caches, and asynchronous transport. Record only what
   evidence supports. Decide here whether the large-scope strategy applies
   (SKILL.md, Large Repositories).
3. List business domains, purposes, boundaries, and technical mappings.
4. Identify core business entities and relationships; a full ERD is unnecessary.
5. Trace representative flows: trigger, input, processing, state changes,
   side effects, integrations, and end condition. Trace one representative
   happy path per major domain rather than every method.
6. Build event and integration maps: producers, consumers, contracts, external
   dependencies, webhooks, and scheduled jobs.
7. Identify data ownership: which module or service writes data or acts as its
   source of truth. Distinguish technical ownership from unconfirmed team ownership.
8. Read representative tests to verify rules and significant exceptions.
9. Record recent development hotspots with sources, time windows, and inference limits.
10. Produce the Project Mental Map, unknowns, coverage, and suggested deep dives.

## Output contract

1. Project purpose and confidence.
2. Main actors and business capabilities.
3. Project topology and stack relevant to business behavior, with the link to
   the zukai architecture diagram (references/diagrams.md).
4. Domain cards: purpose, actors, entities, representative flows, dependencies,
   source entry points, and confidence.
5. Main system flows.
6. Core entities, relationships, and data ownership.
7. Important events: producers, consumers, and business meaning.
8. External integrations, scheduled jobs, and webhooks.
9. Recent development hotspots: time window, evidence, and roadmap caveats.
10. Unknowns, coverage gaps, and suggested deep dives with reasons.
11. A reusable semantic project index and evidence appendix.

`overview` keeps 1, 2, 3, 4 (one line per domain), 10, and a condensed
evidence table; the rest become one line each marked "Not expanded (overview)".
