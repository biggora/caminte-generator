# Agent onboarding evaluation — 2026-12-16

Evaluated commit: `fc94bb6d34bbc62b562675eba3ab75d519e8a6b6`.
Result: **documentation-led application/HTTP CRUD success**.

A fresh-context agent used only AGENTS.md, README, CONTRIBUTING, package
metadata and .nvmrc from an independent local clone. Normal npm ci, packing
and an ordinary archive installation into a separate consumer succeeded.
No implementation, templates, tests or repository package checker was read.

The documented cjs-rest commands generated a SQLite Express application
and User model. Ordinary application npm install used published caminte.
Generated .env/config/package metadata were inspected as directed by README;
no configuration edit was needed. Only PORT was supplied in the process
environment for an available local port.

Real HTTP checks asserted health, create, read, list, update, re-read, delete
and absence after deletion. The application emitted no stderr. The server
process was stopped, its port closed, SQLite integrity_check returned ok
and its User table had no remaining records. The coordinator reran HTTP CRUD
and independently reopened/closed the database successfully.

One post-check evaluator assumption failed: its first audit looked for the
wrong database filename. Enumeration found dbs/database.sqlite and the
harness was corrected. That failed audit is retained separately; the HTTP
flow had already passed. This was not classified as a product failure.

Environment: Windows x64, Node 20.19.4/npm 10.8.2; generator 2.0.0 from this
checkout's archive, caminte 1.0.1 from npm, sqlite3 6.0.1 and Express 5.3.0.
No local-core override, symlink or dependency patch was used. Installation
advisories are retained without remediation.

Limitation: Windows child.kill(SIGTERM) terminates the child. Port closure
and a later SQLite integrity/read/close check were verified; an in-process
graceful-shutdown hook was not tested. No server-adapter or cross-platform
matrix was run. One fresh-context trial cannot establish general agent
performance or improvement over older documentation.

The clone remained clean. API and commands were unchanged; this dated
report is the only addition to the original repository. Raw task, logs,
failed audit, archive, generated app, HTTP assertions and runnable harnesses
are retained locally under
`reports/2026-12-16-agent-onboarding/caminte-generator/` in the enclosing
workspace, outside this repository/npm archive.
