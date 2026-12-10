# TRACE — End-to-End Business Flow

Primary question: which steps connect a specific trigger to its outcome?
Output: End-to-End Flow Trace.

## Process

1. Establish the trigger, actor, input, preconditions, terminal states, and flow scope.
2. Find the entry point and trace each hop across services, events, and external systems.
3. For each step, record rules, state/data changes, outputs, and side effects.
4. Distinguish synchronous/asynchronous execution, transaction boundaries,
   and eventual consistency.
5. Trace significant failure branches: rejection, timeouts, retries, duplicates,
   compensation, or rollback where supported by evidence.
6. Explain completion semantics: API acceptance does not mean downstream work
   has completed; provider acceptance does not mean the recipient received it.
7. Cross-reference tests and contracts; mark hops that remain untraced.
8. Produce the step table, evidence, and PM implications; the flow diagram
   comes from zukai (references/diagrams.md).

Trace hops sequentially in the main session; one flow is not split across
subagents, because each hop depends on the previous one.

## Output contract

Each item is one section of the `step-brainstorming-trace` template, by the id in brackets; `summary`, `scope`, `findings` and `next-steps` come around them (`storage.md`, Outline).

1. [`flow-goal`] Flow goal, actor, trigger, preconditions, and terminal states.
2. [`happy-path`] Happy-path overview and the link to the zukai flow diagram.
3. [`steps`] Step table: step, component, rule, data/state change, output/side effect,
   synchronous/asynchronous execution, and evidence.
4. [`failures`] Failure branches, retries, and compensation where present.
5. [`boundaries`] Cross-service/transaction boundaries and completion semantics.
6. [`implications`] Business implications, unresolved hops, and verification questions.
7. [`evidence`] Evidence appendix.

`overview` keeps every section but shortens 4 and 5 to the branches that
change the outcome; the step table is never dropped.
