# caminte-generator

Generates complete Express 5 applications and their models. Use `cjs-rest`.
For model/route scaffolding in an existing project, use
[caminte-cli](https://github.com/biggora/caminte-cli)'s `caminte` command.
Both packages also register `cjs`; use their distinct executable names.

## Start here

- [README.md](./README.md): application generation, flags and REST routes.
- [CONTRIBUTING.md](./CONTRIBUTING.md): tests, network and local-core setup.
- [Ecosystem guide](https://github.com/biggora/caminte/blob/master/docs/ecosystem.md).

## File map

| Task | Files |
|------|-------|
| Options, scaffolding and generated package.json | `bin/cjs` |
| Accepted adapters and driver dependencies | `lib/adapters.js` |
| Core registry snapshot and driver ranges | `lib/adapter-registry.json`, `lib/driver-versions.json` |
| Registry synchronization and contract tests | `scripts/sync-adapters.js`, `test/adapters.test.js` |
| Validate names, paths, fields and API prefixes | `lib/validator.js` |
| Application, configuration and REST handlers | `templates/js/` |
| Model templates | `templates/model/` |
| View and Docker templates | `templates/ejs/`, `templates/pug/`, `templates/hogan/`, `templates/docker/` |
| Unit, generation and application boot tests | `test/generator.test.js` |
| Installed archive, full HTTP CRUD and process shutdown/restart | `scripts/check-package.js`, `scripts/package-database.cjs` |
| Generated REST input conversion regressions | `test/tools.test.js` |

## Commands

Use the Node version in `.nvmrc`, inside this repository:

```bash
npm ci
npm run lint
npm test
```

The boot test installs a generated application's dependencies, rebuilds
SQLite and makes HTTP requests. It needs npm, network access and a working
native SQLite driver. The boot test runs on every supported test runtime;
inspect pending tests rather than treating skips as successful checks.

## Change recipes and constraints

- Registry snapshots retain `capabilities` as well as names and drivers.
  Copy the complete core registry with the sync script; consult the core's
  generated adapter guide for migration effects and API limitations.

- Keep CommonJS and the surrounding style.
- For a generated-file change, update its template, placeholder replacement
  in `bin/cjs` if needed, and `test/generator.test.js`.
- Templates use literal `{placeholders}`. Keep the generated gitignore at
  `templates/js/_gitignore`; generation writes it as `.gitignore`.
- Validate user inputs through `lib/validator.js` and `lib/adapters.js`.
  The generator accepts the core's Node adapters and aliases case-insensitively;
  HTTP is browser-only. Sync the snapshot with `scripts/sync-adapters.js` as
  described in CONTRIBUTING.md. Keep version ranges separate from aliases.
  Generated configuration uses canonical names; preserve the MariaDB Docker
  image when the requested alias is `mariadb`.
- Preserve existing overwrite confirmation and `--force` behavior.
  There is currently no `--dry-run` option.
- `--typescript` generates TypeScript models and `build:models`; the
  application remains JavaScript. Do not describe it as an all-TypeScript app.
- Default tests use the published core in generated applications.
  `CAMINTE_CORE` opts into packing and installing a local checkout instead;
  report that separately from a published-core result.
- The source-tree CI test job opts into the local-core path. The separate
  package job runs `node scripts/check-package.js` with the published core,
  including on Node 24, and verifies the installed generator archive.
- Archive shutdown checks terminate the existing bin/www process, verify port
  release and SQLite integrity, and restart on the same database. Do not call
  that graceful shutdown: the generated entry point has no signal handler.

Historical results are in [the baseline](./docs/maintenance/baseline-2026-12-16.md).
Full archive CRUD and process shutdown/restart verification is recorded in
[the Windows/Linux follow-up](./docs/maintenance/archive-crud-shutdown-2026-12-16.md).
Candidate release verification is recorded in
[the release preparation](./docs/maintenance/release-preparation-2026-12-16.md).
