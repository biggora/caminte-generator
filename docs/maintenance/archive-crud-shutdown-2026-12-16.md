# Archive HTTP CRUD and shutdown checks — 2026-12-16

Base commit: `97d6913`. The existing archive checker now tests the complete
SQLite HTTP lifecycle of the actual generated bin/www entry point, with ordinary
published dependencies. Public commands, manifests and application bootstrap
remain unchanged. The only template behavior fix preserves JSON Boolean values.

## Checks and discovered defect

For both initial launch and a restart on the same port/database, the checker
asserts health, an empty collection, POST/201, GET by ID/200 and persisted fields,
list membership, PUT/200, a separate GET proving the updated fields, DELETE/204,
GET/404 and an empty collection after deletion. JSON true and false must survive
the create/update/read cycle; SQLite's 0/1 representation is compared numerically.

The first expanded run failed: JSON true was saved as false. The generated
tools.parseBool previously applied parseInt to a Boolean. A one-line template
fix returns actual booleans unchanged. The regression test failed before the
fix and passed afterwards; existing string/numeric input behavior is also tested.
No field types, routes, response shapes or commands were changed.

## Shutdown contract

The generated bin/www has no SIGTERM/SIGINT graceful-shutdown handler. The checker
does not inject one or change bootstrap. It sends SIGTERM to the running child,
waits for its stdio to close, requires the expected SIGTERM termination and empty
application stderr, then verifies a new TCP connection is refused. A deadline
prevents hangs; SIGKILL is only a failure cleanup and never a successful outcome.

A separate read-only SQLite connection verifies PRAGMA integrity_check=ok and
zero remaining User rows, then explicitly closes. Database rename/restoration
must succeed. The next launch uses the same port/file and repeats full CRUD.
This verifies actual process termination, resource reuse and database integrity.
It does **not** establish an in-process graceful database disconnect, transaction
draining or shutdown during an active request. Windows process termination and
Linux's default SIGTERM action are both tested without being called graceful.

The repository-only package-database.cjs audit helper is copied into the clean
application consumer and excluded from the generator archive. Existing CI lint
includes it; the existing package job runs the expanded check. Guarded temporary
cleanup uses bounded retries for Windows locks.

## Verification

| Platform/runtime | Full CRUD, shutdown, audit and restart |
|------------------|---------------------------------------|
| Windows x64, Node 20.19.4 | Passed |
| Windows x64, Node 24.21.0 | Passed |
| Linux x64, Node 20.20.2, Debian trixie/glibc 2.41 | Passed |
| Linux x64, Node 24.24.0, Debian trixie/glibc 2.41 | Passed |

All consumers installed published caminte 1.0.1. All eight generated server
launches across the matrix passed CRUD and the expected termination checks;
application and SQLite audit stderr stayed empty. The Windows full suite passed
245 tests, including the two new Boolean regression cases and the existing boot
test. Lint had zero errors and three existing warnings.

Linux containers used cached node:20-trixie-slim and node:24-trixie images with
read-only source mounts and clean Linux consumers/native dependencies. All
exited zero and were removed. Node 22, additional Linux distributions, other
adapters and remote GitHub Actions were not run locally. npm's existing multer /
prebuild-install deprecations, update notices and install-scripts policy warnings
are retained without dependency changes; they are not application stderr.

Raw logs, red Boolean assertions, container IDs/images and zero exit statuses
are retained in the enclosing workspace at
`reports/2026-12-16-archive-process-checks/`. The same stage records the store's
cross-process SQLite checks. The core and CLI repositories stayed clean; no
commits or publishing were performed during validation.
