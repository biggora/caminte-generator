# Contributing to caminte-generator

caminte-generator is an independent repository; no sibling checkout is
required for its default tests. See [AGENTS.md](https://github.com/biggora/caminte-generator/blob/master/AGENTS.md) for a file map.
Use `cjs-rest` for this tool and `caminte` for caminte-cli; both still register `cjs`.

## Getting started

Working on the repository needs Node.js 20.19 or newer (the package runs on
Node.js 18 or newer) and npm. POSIX shell examples below use bash;
PowerShell examples are included for the local-core environment variable.

```bash
git clone https://github.com/biggora/caminte-generator.git
cd caminte-generator
npm ci
```

## Before you open a pull request

```bash
npm run lint      # ESLint; it must end without an error
npm test          # unit, generation and application boot tests; inspect skips
```

One of the tests generates an application, installs its dependencies and
starts it, so `npm test` needs the network. It runs `npm` from the PATH; a
machine whose `npm` is broken can name another command in the environment
variable `CAMINTE_NPM`.

The application that test starts installs `caminte@^1.0.0` from npm. To
test against unreleased local changes in `caminte`, set `CAMINTE_CORE` to
the path of your local `caminte` checkout.

These are different checks. Run the default case with CAMINTE_CORE unset;
then, if needed, opt into a local core:

```bash
# POSIX shell, from this repository
CAMINTE_CORE=/absolute/path/to/caminte npm test
```

```powershell
$env:CAMINTE_CORE = 'C:\absolute\path\to\caminte'
npm test
Remove-Item Env:CAMINTE_CORE
```

The test packs that checkout and installs its archive into the generated
application. The source-tree CI test job sets CAMINTE_CORE to check this
local-core path; the separate package job uses published dependencies.
On Node 24 and later the existing boot test skips without
CAMINTE_CORE, based on an outdated publication assumption. Inspect the
pending count; a skipped boot test does not confirm published-core startup.
That condition is recorded here, not changed by this documentation update.

Initialization itself does not install dependencies. To check a generated
application, run `npm install` inside it, generate a model and start it.
TypeScript models additionally need the generated `npm run build:models`.
There is no dry-run option; use temporary directories for examples.

## Baseline and archive contents

Record `git rev-parse HEAD`, `node --version` and `npm --version` inside this
repository; a version manager can select a different Node version there.
Record the core mode and test skips. See the
[December 2026 baseline](https://github.com/biggora/caminte-generator/blob/master/docs/maintenance/baseline-2026-12-16.md) for the
original run, including the generated application startup result.

`npm pack --dry-run --json --ignore-scripts` lists publishable files.
The package includes templates and this contribution guide; historical
reports, agent instructions and test tooling remain repository-only.

From a source checkout, run `node scripts/check-package.js`. It installs a
real archive into a new temporary project, checks documentation and links,
checks `cjs-rest`, generates a SQLite application and model, installs its
ordinary npm dependencies, starts `bin/www` and exercises `/health` and REST
create/read/list/update/re-read/delete requests, including 404 and an empty list
after deletion. It checks JSON Boolean values after persistence. After SIGTERM
it requires child termination within a deadline, empty application stderr, a
closed port, SQLite integrity_check=ok and no remaining User rows, plus successful
database rename/restoration. It repeats full CRUD after restarting bin/www on
the same port/database. SQLite audit connections are explicitly closed.

The generated bin/www has no graceful-shutdown handler. On Windows SIGTERM
terminates the process; on Linux its default signal action ends it. This check
verifies that actual termination/restart contract, not an in-process graceful
database disconnect. The fallback SIGKILL is used only on timeout, which fails
the check. No replacement application shutdown handler is installed.

Unlike the older source-tree boot test, this check
does not skip on Node 24 and does not substitute CAMINTE_CORE. It needs npm,
network access and a working native SQLite installation. CI and publishing
run it separately from the local-core tests. Successful projects are removed;
failed projects are retained with their path printed. A nonstandard npm
layout can use `npm exec -- node scripts/check-package.js`.

## Adapter registry synchronization

`lib/adapter-registry.json` is a snapshot of the core's
`lib/adapter-registry.json`. `lib/adapters.js` derives accepted names,
canonical names, aliases, npm packages and help from it. Both JSON data files
are shipped in the npm archive; no sibling checkout or new core release is
needed at runtime. Version ranges live separately in `lib/driver-versions.json`
because the core registry does not specify versions.

The snapshot also includes `capabilities` (runtime, transactions, raw queries,
migration effects and schema checks). These describe Caminte operations, not
all driver features. Synchronization and its drift check copy and compare the
complete entries; keep these fields when updating names or driver packages.
The core's adapter guide documents the field values and behavior tests.

After reviewing a core registry update, run from this repository:

```bash
node scripts/sync-adapters.js ../caminte/lib/adapter-registry.json
node scripts/sync-adapters.js ../caminte/lib/adapter-registry.json --check
npm run lint -- scripts/check-package.js scripts/sync-adapters.js
npm test
node scripts/check-package.js
```

Adjust the source path for your checkout. Synchronization refuses a new npm
driver until its version range is reviewed. CI checks the snapshot against
the default branch of `biggora/caminte`; push core registry updates there before
the corresponding tooling changes. Never edit aliases in the snapshot alone.
When adding an adapter, also review connection defaults and Docker support.
Tests cover normalization, dependencies, help, drift, and archive generation
using an uppercase `SQLITE` alias with the published core.

## Templates

- The templates are plain files with `{placeholders}` in `templates/`; the
  generator copies them and replaces the placeholders. A new placeholder is
  replaced in every template that has it.
- A file of the generated application that is named `.gitignore` cannot be
  shipped under that name: npm leaves such a file out of a package. It is
  kept as `templates/js/_gitignore` and written as `.gitignore`.
- Before a template is read, the names that went into it (application
  name, model name, field names, paths, adapter, api prefix) are checked by
  `lib/validator.js` and `lib/adapters.js`.

## Commit messages

Follow [Conventional Commits](https://www.conventionalcommits.org/):
`type(scope): subject`.

## Reporting issues

Name the Node.js version, the caminte-generator version and the options you
gave to `cjs-rest`, and show the smallest command that shows the problem.

## License

By contributing, you agree that your contributions will be licensed under
the [MIT License](./LICENSE).
