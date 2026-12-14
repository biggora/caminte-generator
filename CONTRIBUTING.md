# Contributing to caminte-generator

caminte-generator is its own repository, next to `caminte`, `caminte-cli` and
`connect-caminte`.

## Getting started

Working on the repository needs Node.js 20.19 or newer (the package runs on
Node.js 18 or newer), npm and bash.

```bash
git clone https://github.com/biggora/caminte-generator.git
cd caminte-generator
npm install
```

## Before you open a pull request

```bash
npm run lint      # ESLint; it must end without an error
npm test          # 198 tests
```

One of the tests generates an application, installs its dependencies and
starts it, so `npm test` needs the network. It runs `npm` from the PATH; a
machine whose `npm` is broken can name another command in the environment
variable `CAMINTE_NPM`.

The application that test starts installs `caminte` from npm, and the
published `caminte@0.4.1` cannot run on Node.js 24. `CAMINTE_CORE` names
a checkout of the core that the application gets instead; the continuous
integration sets it, and without it the test is skipped on Node.js 24.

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
gave to `cjs`, and show the smallest command that shows the problem.

## License

By contributing, you agree that your contributions will be licensed under
the [MIT License](./LICENSE).
