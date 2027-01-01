# Change history

## 10.0.0

### Major Changes

- 7969894: The release train: the ranges of @mark1russell7/text change to a version outside the old range. This release has breaking changes.

## 9.0.0

### Major Changes

- 3fc03c3: The release train: the ranges of @mark1russell7/text change to a version outside the old range. This release has breaking changes.

## 8.0.1

### Patch Changes

- Release the files that the current dependencies build. The shipped files differed from npm at the same version, and no code of the package changed (a dependency or tool update).

## 8.0.0

### Major Changes

- f6fac91: The release train: the ranges of @mark1russell7/text change to a version outside the old range. This release has breaking changes.

## 7.0.0

### Major Changes

- 7e1291b: The release train: the ranges of @mark1russell7/text change to a version outside the old range. This release has breaking changes.

## 6.0.0

### Major Changes

- 9d09d64: The release train: the ranges of @mark1russell7/text change to a version outside the old range. This release has breaking changes.

## 5.0.0

### Major Changes

- 01c6b35: The release train: the ranges of @mark1russell7/text change to a version outside the old range. This release has breaking changes.

## 4.0.0

### Major Changes

- d8a0e56: The release train: the ranges of @mark1russell7/text change to a version outside the old range. This release has breaking changes.

## 3.0.0

### Major Changes

- d410b01: The release train: the ranges of @mark1russell7/text change to a version outside the old range. This release has breaking changes.

## 2.1.9

### Patch Changes

- b9bd646: The CLI writes its output with the printer of `@mark1russell7/text`, which is the first dependency of the package. The text, the streams and the exit codes are the same. A token in the error text of `cue` now has a mark in its place.

## 2.1.8

### Patch Changes

- 4a824f5: Each public function has a text for each parameter, and each public record has a text for each field. A tool that is made from the types of the package shows these texts to its user. The behaviour does not change.

## 2.1.7

### Patch Changes

- 75b6a4f: The package is built with TypeScript 7. The API is the same.

## 2.1.6

### Patch Changes

- Release the files that the current dependencies build. The shipped files differed from npm at the same version, and no code of the package changed (a dependency or tool update).

## 2.1.5

### Patch Changes

- 014168e: An automated dependency update changes the shipped files, so this PATCH ships them.
- 14fd065: An automated dependency update changes the shipped files, so this PATCH ships them.

## 2.1.4

PATCH: each entry of `exports` of the package has the condition `default` too, and the dev dependencies are current. No API changes.

### Changes

- The entries `.` and `./core` of `exports` give `default` after `import` (the rule exports-require of conventions 0.41.2). A resolver that does not know the condition `import` finds the same file.
- The dev dependencies `@mark1russell7/api-report` 0.5.5, `@mark1russell7/conventions` 0.41.2 and `@mark1russell7/site-pages` 0.4.7.

## 2.1.3

PATCH: npm does not pack the build info file of tsc. The list `files` of a generated package changes. No export changes.

### Fixes

- The `ts` feature gives `"files": ["dist", "!dist/.tsbuildinfo", "src"]`. The lib preset writes `dist/.tsbuildinfo`, and before, `"dist"` packed it.
- The file changes on each build, also after a bump of a dev dependency. Then the release stopped, because the packed files of an unchanged version differed from npm.
- `cue-config generate` puts the negation after `"dist"` in the list `files` of an existing package too.
- The package `@mark1russell7/cue` does not pack its own `dist/.tsbuildinfo`.
- The record `site/src/cue-table.json` and the fixture `test/fixtures/generate-1.0.2.json` have the new entry.

## 2.1.2

PATCH: a name of the prototype is not a feature or a preset. No export changes.

### Fixes

- `resolveFeatures` gives a requested name of the prototype (for example `constructor`, `toString` or `__proto__`) to `onUnknown`, and skips it. Before, the name found the prototype, and the function threw a `TypeError`.
- `presetFeatures` throws the error of an unknown preset for such a name. Before, it threw "not iterable".
- The commands `init --preset`, `add` and `generate` of `cue-config` refuse such a name as an unknown preset or feature.
- Each lookup reads only the own keys of `features` and `presets` (`Object.hasOwn`).

## 2.1.1

PATCH: the `cue` feature gives a current range, and CI starts the conventions check. No export changes.

### Fixes

- The `cue` feature gives the devDependency `"@mark1russell7/cue": "^2.1.0"`, not `"^1.0.0"`. Thus a new package gets the current presets.
- The record `site/src/cue-table.json` and the fixture `test/fixtures/generate-1.0.2.json` have the new range.

### Repository

- CI starts `check:conventions` of `@mark1russell7/conventions`.
- The test file `test/generate.test.mjs` is now `test/generate.test.ts`. The new `tsconfig.test.json` type-checks it, and `typecheck` starts it.
- A push run of `ci.yml` and `security.yml` finishes. A newer push cancels only the run of a pull request.
- The schedules of `security.yml` and `pages.yml` start at the minutes of the rule `runner-budget`.
- `pnpm-workspace.yaml` sets the trust policy `no-downgrade` for the versions of the last 7 days.

## 2.1.0

MINOR: the new entry point `@mark1russell7/cue/core`.

### Functions

- The entry `@mark1russell7/cue/core` has the steps of `generate` that do not need Node.js or CUE. A browser can start it.
- It has `resolveFeatures`, `mergePackageJson`, `generateTsconfigFiles` and `tsconfigPresetOf`, which moved from `features.ts` and `generate.ts`. The old entry points export them too.
- It has the new functions `cueFileOf`, `cueFiles`, `cueEvalArgs`, `featureToFieldName`, `gitignoreText`, `dependenciesJsonText` and `generateFiles`, and the object `cueTargets`.
- The CLI uses the core. `generate` writes the same files as 2.0.0.
- The new site at `https://mark1russell7.github.io/cue/` starts the core in the browser. A browser cannot start CUE, so the site reads a record of the output of `cue eval`. CI makes the record again and compares it.

## 2.0.0

MAJOR: the base preset refuses the TypeScript syntax that Node cannot strip.

### Breaking changes

- `base.json` sets `erasableSyntaxOnly`. Each preset extends it. Thus `tsc` gives the error TS1294 for an `enum`, a `namespace` with code, and a parameter property, for example `constructor(private x: number)`.
- The reason: Node runs a `.ts` file only when it can strip the types. With such syntax, `node` stops at the start with `ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX`, but `tsc` and `vitest` accept the file. On 2026-11-03 a parameter property stopped a scheduled run of a tool at the start, and its tests passed.
- To update: change an `enum` to an object `as const` and a union type of its values. Change a parameter property to a field and an assignment in the constructor.
- A package that cannot change sets `"erasableSyntaxOnly": false` in its own `tsconfig.json`. The rule `cue-preset` of `@mark1russell7/conventions` reports it, so the package also keeps an exception with its reason.
- The schema of a `tsconfig.json` has the option `erasableSyntaxOnly`.

## 1.1.0

MINOR: new opt-in test preset.

### Functions

- The new feature `test` type-checks the tests of a package. It is off by default. To turn it on, run `npx cue-config add test` and then `npx cue-config generate`. The README tells the details ("Type-check the tests").
- With the `test` feature, `generate` writes `tsconfig.test.json`. It extends `./tsconfig.json` and the new preset `@mark1russell7/cue/ts/config/test.json`. The preset includes `src/`, `test/`, `__tests__/`, `e2e/`, `bench/`, `*.config.ts` and `*.config.mts`, and it emits nothing.
- With the `test` feature, the `typecheck` script is `tsc --noEmit && tsc -p tsconfig.test.json`. With the `vitest` feature too, the `test` script is `vitest run`, with no `--passWithNoTests`.
- `generate` gives the new value to a script that has the value of an earlier `generate` (`"typecheck": "tsc --noEmit"`, `"test": "vitest run --passWithNoTests"`). Other existing scripts stay.
- `tsconfigPresets` has the new name `test`. The schema of `features.json` has the features `vitest` and `test`. The schema of `dependencies.json` has the feature `test`.
- CI installs the `cue` CLI (v0.15.1) and starts `pnpm test` too.

Without the `test` feature, `generate` writes the same files as 1.0.2. The tests compare the files of 16 feature sets with the files of 1.0.2 (`test/fixtures/`).

## 1.0.2

### Corrections

- `generate` gives the type `module` of the `ts` feature to a package that has the type `commonjs`. For example, `npm init` writes `"type": "commonjs"`. In 1.0.1, `generate` kept that type, and `tsc` (`ts.json`, `verbatimModuleSyntax`) did not compile the package. A generated `commonjs` (the `node-cjs` feature) is still only a default, so a `node-cjs` package with the type `module` keeps its type.

## 1.0.1

### Corrections

- The `node-cjs` feature makes a CommonJS package. Before, the `ts` feature always set `"type": "module"`, so `tsc` (module `NodeNext`) emitted ES modules. The new file `npm/package/nodeCjs.cue` sets `"type": "commonjs"` and adds a `require` condition to `exports["."]`.
- `generate` keeps the `type` of an existing `package.json`, as it keeps the entry points. Before, the generated `type` replaced it. Thus `generate` does not change the `type` of a package that has one.
- `generate` makes the link `cue.mod/pkg/mark1russell7.cue` again when it goes to a different folder or to a folder that does not exist. Under pnpm, the path of the package changes with each version. Before, a stale link stopped `generate` with an error, after it wrote `package.json`, `tsconfig.json` and `.gitignore`.
- `pnpm test` starts the tests of the merge, of the link and of the CUE files of the features (`test/`). The CUE tests need the `cue` CLI.

## 1.0.0

The first version on npm. Before, projects installed the package from GitHub (`github:mark1russell7/cue`).

`@mark1russell7/cue` generates the configuration files of a TypeScript project from a list of features. A project lists its features in `dependencies.json` (for example `ts`, `node`, `vitest`). The `cue-config` CLI resolves the features that they need, evaluates the CUE files of the package, and writes `package.json`, `tsconfig.json` and `.gitignore`. CUE schemas validate the result.

### Functions

- The `cue-config` CLI: `init` (with the presets `lib`, `react-lib` and `app`), `add`, `remove`, `generate`, `validate`, `validate-manifest` and `validate-structure`.
- The features `git`, `npm`, `ts`, `node`, `node-cjs`, `react`, `vite`, `vite-react`, `cue` and `vitest`.
- Shared tsconfig presets in `ts/config/` (`base`, `esm`, `cjs`, `lib`, `ts`, `node`, `node-cjs`, `vite`, `react`).
- A library entry point: `readFeatures`, `resolveFeatures`, `presetFeatures`, `tsconfigPresetPath`, `tsconfigPresets` and `packageRoot`.

### Corrections

- `generate` keeps the entry points of a package (`exports`, `main`, `types`, `bin`, `sideEffects`). Before, a generated `exports` with only `.` replaced the other entry points of a package.
- The `vitest` feature has a CUE file (it adds the `vitest` dev dependency and the `test` script) and a schema entry. Before, it generated nothing, and `cue-config validate` refused what `cue-config init` wrote.
- The setup of `cue.mod` links the package with `fs.symlinkSync` (a junction on Windows) and copies it with `fs.cpSync`. Before, it ran shell commands that Windows does not have.
- The `node` preset adds the Node.js types.
- `generate` no longer writes `pnpm.onlyBuiltDependencies`, which pnpm 11 and later ignore in `package.json`.
- The library entry point exists. Before, `main` and `exports["."]` named `dist/index.js`, and the package did not have that file.
