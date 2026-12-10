# Large Repositories


Use parallel read-only subagents when the topology scan shows a large scope: a
monorepo with three or more deployable apps or services, or a ROOT or DOMAIN
scope spanning more than about five business domains. Do not use them for a
small repository, or for TRACE, whose hops depend on each other.

1. The main session does the topology scan itself, then splits the scope into
   non-overlapping parts (one app, service, or domain each), at most five
   subagents at a time, using the `Explore` agent type when available.
2. Each brief names: the paths in scope, the business question for that part,
   the Observed / Inferred / Unknown and confidence rules, the evidence table
   format, "read only, modify nothing", "no secrets or personal data",
   "cite paths and line ranges only when verified", the evidence-map rows to
   cover (`references/evidence-map.md`), and the reply format: the evidence
   table, one paragraph on the scope taken and what was left out, and the list
   of files used, one project-relative path per line.
3. The main session traces the edges between parts itself (cross-service
   calls, events, shared data), because no subagent sees both ends.
4. Subagent output is evidence to verify, not the report: re-read the source of
   every finding that drives a conclusion or is rated High before using it,
   resolve conflicts between parts, and assign the report's IDs.
5. The coverage section says which parts were explored by subagents. Files a
   subagent used go into `sources:` only for findings the report keeps, after
   the re-read of step 4.
