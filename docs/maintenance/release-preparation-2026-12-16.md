# Release preparation — 2026-12-16

Candidate: **caminte-generator 2.0.1**, prepared from base commit `a16bce3`.
Not published or tagged by this stage.

Registry latest was 2.0.0; its gitHead and local/remote v2.0.0 match commit
`1e92dfe`. Version 2.0.1 and tag v2.0.1 were free at checking. package.json and
both lockfile version entries now say 2.0.1. Dependency resolutions, generated
core range ^1.0.0, runtime/templates and commands are unchanged in this stage.

The changelog assigns adapter metadata/help/default fixes, packaged documentation,
JSON Boolean preservation and full HTTP CRUD/shutdown archive checks to 2.0.1.
The obsolete Node 24 published-core boot-test skip was removed. AGENTS and
CONTRIBUTING now describe its unconditional runtime coverage; CI's local-core
mode remains a separate compatibility path, with corrected comments. The publish
workflow now lints package-database.cjs as CI already does.

An independent staging clone ran normal npm ci with CAMINTE_CORE unset. Windows
Node 24.21.0 passed lint, registry drift checking and all 245 tests with zero
pending, including actual published-core application boot. Archive checks passed
on Windows and Linux Node 24.24.0 (Debian trixie/glibc 2.41) with published core
1.0.1: complete HTTP CRUD, persisted Boolean values, SIGTERM process termination,
port release, SQLite integrity/empty table and restart on the same port/database.

A separate clean cohort installed all four prepared archives with core 1.0.2.
This generator created an application which, after explicitly installing that
core archive, passed full HTTP CRUD and process termination/SQLite auditing.
No replacement bootstrap or graceful-shutdown handler was added. Terminating
bin/www remains process termination, not a graceful in-process disconnect.

Exact archives, hashes, registry/tag records and logs are retained at
`reports/2026-12-16-release-preparation/` in the enclosing workspace. final-archives
contains the final working-tree artifacts, retested on Windows/Linux and together
as a candidate cohort. Clone archive differences were verified as CRLF/LF only;
their separate hashes remain recorded.
Core should
be released first. Remote Actions, Node 20/22, other adapters and distributions
were not rerun in this stage. No commits, tags, push or publication were performed.
