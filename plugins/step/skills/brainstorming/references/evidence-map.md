# Evidence Map

Where to look for each kind of question, and how what is found is written in
the report. Read this file before exploring. The table at the end says which
rows a mode must cover; the scope line (SKILL.md, Settle the scope) says where.

## How to use it

- Start from the row of the question, search the places it lists in the
  chosen scope, and write what is found the way its **Record** line says.
- The places are examples for common stacks (ASP.NET / .NET, Angular and
  TypeScript, JavaScript, T-SQL). In another stack, look for the thing that
  plays the same part.
- A row whose places hold nothing is not Missing: write it as Unknown and name
  the places searched (SKILL.md, Not found = missing). The coverage section
  lists every required row with "searched, nothing found" and those places.
- Each **Pitfall** is a case where the obvious reading is wrong. Check it
  before rating a finding High.
- Every file a finding comes from is a `--source` of the report
  (storage.md, Sources of a report).

## 1. Entry points and triggers

**Look in:** route tables and controllers (`[Route]`, `[Http*]`,
`RouteConfig`, `MapControllerRoute`, minimal-API `Map*`, Express or Nest
routers); Angular routes and the component handlers behind buttons and form
submits; message consumers and event handlers; schedulers (`IHostedService`,
`BackgroundService`, Hangfire, Quartz, SQL Agent jobs, cron entries in CI or
deployment files, Windows Task Scheduler scripts); webhooks; CLI commands;
database triggers.

**Record:** one trigger-map row each: trigger type, actor, entry point
(symbol), file.

**Pitfall:** a handler that exists but is not reachable (route commented out,
registration missing, behind a flag). Check the registration, not only the
method.

## 2. Actors and permissions

**Look in:** `[Authorize]` roles and policies, `AddAuthorization`, filters and
middleware, Angular route guards (`canActivate`) and menu definitions, role
enums and role or right tables, checks inside services (`if (user.FacilityId
!= ...)`), views or procedures that filter by tenant or user.

**Record:** actor × capability: who may do what, and where it is enforced
(UI, API, database).

**Pitfall:** a button hidden in the UI is not a permission. When only the UI
checks, write it as its own finding (the API allows it).

## 3. Business rules

**Look in:** validators (FluentValidation, DataAnnotations, Angular
`Validators` and custom validators), guard clauses that throw or return an
error, error codes and their messages in resource or i18n files, database
constraints (`CHECK`, `UNIQUE`, `NOT NULL`, defaults, foreign keys),
`THROW` / `RAISERROR` in procedures, thresholds in configuration.

**Record:** the rule in business words, the condition as the code states it
(the literal value: `30` days, `>= 18`), where it is enforced, and the message
the user sees.

**Pitfall:** the same rule enforced in several layers with different values
(UI allows 100 characters, the column holds 50). Write the difference as its
own finding.

## 4. States and lifecycle

**Look in:** status enums and constants, status columns and their lookup
tables, every place that assigns a status, guards that check a status before
an action, state-machine configuration.

**Record:** a state table: from, event (the method or action), guard, to,
file. The default status a new record gets, and where it is set.

**Pitfall:** a status that nothing sets, or one that is set but nothing reads.
Name it; do not drop it to make the table tidy.

## 5. Data and ownership

**Look in:** entities, `DbContext`, EDMX, migrations and schema scripts,
repositories, procedures that `INSERT` / `UPDATE` / `DELETE`, SQL strings in
Dapper or ADO.NET calls, soft-delete flags, audit columns.

**Record:** entity, who writes it (module, procedure), who reads it, and which
one is the source of truth.

**Pitfall:** two writers of the same data (an API and a nightly procedure).
Write it as its own finding.

## 6. Side effects and integrations

**Look in:** HTTP clients to other systems, mail, SMS and push senders, file
and blob storage, queue publishers and outbox tables, third-party SDKs, PDF,
CSV or report generators, audit and notification tables.

**Record:** the side effect, what triggers it, sync or async, inside or
outside the transaction, and what happens when it fails.

**Pitfall:** an accepted call is not a completed effect (the provider accepted
the mail; nothing proves it was delivered).

## 7. Transactions, async work and failure

**Look in:** `TransactionScope`, `BeginTransaction`, where `SaveChanges` is
called, `BEGIN TRAN` and `TRY...CATCH` in procedures, retry policies (Polly,
job retries), `catch` blocks that log and continue, idempotency keys, unique
constraints that stop duplicates.

**Record:** the transaction boundary, the retries, and what is left half done
when a step fails (partial completion).

**Pitfall:** a `catch` that swallows the error turns a failure into a silent
success. Check what the caller sees.

## 8. Configuration and feature flags

**Look in:** `appsettings*.json`, `Web.config` and its transforms, environment
variable names, Angular `environment*.ts`, feature-flag and tenant-setting
tables, `#if` blocks.

**Record:** which setting turns the behavior on or off, and its value per
environment only when the files state it. Names only, never secret values.

**Pitfall:** code that exists behind a flag whose value is unknown is Present
in code and Unknown in production (SKILL.md, Code = production).

## 9. User interface

**Look in:** Angular templates (`*ngIf`, `[disabled]`, `@if`), component logic,
Razor views, legacy page scripts, labels in resource and i18n files.

**Record:** what the user sees and can do at each step. The labels of the UI
are the business words of the report; use them for the names of steps and
rules.

## 10. Tests and documents

**Look in:** test names and assertions, end-to-end specs, OpenAPI and other
contracts, README, `docs/`, decision records, wiki exports. Comments last.

**Record:** expected behavior from tests (Observed: the test expects it, not
proof that it passes), intent and rationale from documents with their source.

## Rows each mode must cover

| Mode | Must cover | Cover when the subject touches them |
|---|---|---|
| ROOT | 1, 2, 5, 6, 8 at the level of the whole project | 3, 4 for one representative flow per domain |
| DOMAIN | 1, 2, 3, 4, 5, 6, 10 | 7, 8, 9 |
| TRACE | 1, 3, 4, 5, 6, 7 along the traced path | 2, 8, 9, 10 |
| CHANGE | every row the change touches, plus 2, 8, 10 | any row an Impact Matrix line depends on |
