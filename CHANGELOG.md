# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [2.0.1] - 2026-12-16

- Include contribution documentation in npm archives and repository agent
  instructions; run the published-core boot test on Node 24 without a skip.

- Verify full HTTP CRUD, JSON Boolean persistence, process termination, port
  release, SQLite integrity and restart in clean archive consumers.
- Preserve JSON true/false values in the generated REST Boolean converter;
  retain existing string/numeric parsing and public commands.

- Include core adapter capabilities in the registry snapshot, synchronization
  checks and archive tests; retain existing commands and generated APIs.

- Derive Node adapter names, aliases, driver dependencies and help from a
  bundled snapshot of the caminte registry, with an explicit sync script and
  CI drift check. Preserve existing commands and driver version ranges.
- Accept core aliases case-insensitively and write canonical adapter names
  into generated configuration, including `postgresql` and `arangodb`.
- Add Riak scaffolding; keep browser-only HTTP out of server applications.
- Preserve the MariaDB Docker image when canonicalizing its adapter to mysql.
- Set adapter-specific ports instead of falling back to MySQL for Firebird,
  Neo4j, ArangoDB, Cassandra, Couchbase, Riak and memory.
- Test alias generation, registry synchronization and installed npm archives.

## [2.0.0] - 2026-12-15

Major modernized release (previous release on npm was `1.0.4` from 2016-07-03); everything below comes after it.

### Added

- `--typescript` (`-T`): TypeScript model definitions in `models/*.ts`,
  compiled in place with `npm run build:models`; the application itself stays
  JavaScript
- `--docker` (`-D`): a `Dockerfile` and a `docker-compose.yml` in the
  generated application
- `.env` and `.env.example` in the generated application, with the settings
  of the chosen database
- `--pug` (`-P`): pug templates (`--jade` is kept as a hidden alias of it)
- A `/health` route in the generated application
- Validation of application names, model names, field names and paths
  (`lib/validator.js`) and a registry of the adapters (`lib/adapters.js`):
  an unknown adapter or an invalid api prefix is refused with a clear
  message and a non-zero exit code

### Changed

- The generated application targets Express 5, `caminte@^1.0.0`, and modern
  database driver versions aligned with `caminte@1.0.0`.
- The ignore file of the generated application is kept as
  `templates/js/_gitignore` and written as `.gitignore`. npm leaves a file
  named `.gitignore` out of a package, so the installed generator could not
  find it: the application it generated lacked `.gitignore`,
  `.gitattributes`, `.env` and `config/`, and the generator still exited
  with code 0.
- Node.js 18 or newer (`engines.node` is `>=18.0.0`). Working on the
  repository needs Node.js 20.19 or newer.
- ESLint 10 with a flat config and `npm run lint`; workflows on GitHub
  Actions for the tests and for the release on a tag `v*`; Dependabot.
- `overrides` in `package.json` install glob 15 and minimatch 11 for mocha,
  which asks for the versions that have advisories of December 2026
- A `files` whitelist: the package contains `bin/`, `lib/`, `templates/`
  and this file.
- The tests: 199 (`npm test`). The end-to-end test installs and starts a
  generated application; it runs npm from the PATH, or the command named by
  the environment variable `CAMINTE_NPM` when that is set. `CAMINTE_CORE`
  can optionally point to a local checkout of `caminte` for testing
  unreleased core changes.
- The README says what the commands make: the settings of `.env` and of
  `config/index.js`, the fields with their types and defaults, the
  adapters the tool knows (riak was listed and is not one; mariadb,
  mongoose, arango, cassandra, couchbase and firebird were missing), the
  structure of the generated application with what each option adds, the
  shape of a page of `index`, and that an answer can be XML. The
  tracking beacons of two services that are gone were removed.

### Fixed

- A default that is not a number or a boolean (`name:string:todo`) was
  written into the model as the bare word, and the model failed with a
  `ReferenceError` on its first use. It is written as the string it is
  now; a number and `true` / `false` are written as they were.

### Removed

- The jade templates (replaced by pug) and the `.jshintrc` template of the
  generated application

## [1.0.4] - 2016-07-03

The last release on npm before this changelog was kept; the commit history
of the repository says what it changed.

## [1.0.0] - 2016-06-19

First release of the generator.

[Unreleased]: https://github.com/biggora/caminte-generator/compare/v2.0.0...HEAD
[2.0.0]: https://github.com/biggora/caminte-generator/compare/v1.0.0...v2.0.0
[1.0.0]: https://github.com/biggora/caminte-generator/releases/tag/v1.0.0
