// The tests of the output of the CLI (dist/cli.js): the text, the stream and the exit code of each command.
// Start them with "pnpm test" after "pnpm build". A small program takes the place of the cue CLI, so no test skips.

import { spawn, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { after, before, describe, it } from 'node:test';
import assert from 'node:assert/strict';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cli = join(root, 'dist', 'cli.js');

/** The output of one run of the CLI. */
interface Run {
  status: number | null;
  stdout: string;
  stderr: string;
}

/** The mode of the program that takes the place of the cue CLI. */
type FakeCue = 'works' | 'fails' | 'absent';

/**
 * The program that takes the place of the cue CLI. "cue eval" gives a small package.json or a list of patterns, by its
 * arguments. In the mode "fails", "cue eval" and "cue vet" fail, and "cue eval" writes a text with a token.
 */
const FAKE_CUE = `#!${process.execPath}
const command = process.argv[2];
if (command !== 'version' && process.env.FAKE_CUE === 'fails') {
  if (command === 'eval') process.stderr.write('some: conflict ' + process.env.FAKE_CUE_TEXT + '\\n');
  process.exit(3);
}
if (command === 'eval') {
  const ignore = process.argv.includes('patterns');
  process.stdout.write(JSON.stringify(ignore ? ['node_modules'] : { name: 'x', type: 'module' }));
}
`;

let temp = '';
let bin = '';
let count = 0;

/** This function makes an empty project folder with the files of `files`. */
function project(files: Record<string, string> = {}): string {
  const dir = join(temp, `project-${count++}`);
  mkdirSync(dir);
  for (const [name, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, name)), { recursive: true });
    writeFileSync(join(dir, name), text);
  }
  return dir;
}

/** The environment of a run. HOME is an empty folder, so the CLI finds no ecosystem manifest there. */
function environment(cue: FakeCue, cueText = ''): NodeJS.ProcessEnv {
  const path = cue === 'absent' ? join(temp, 'no-bin') : [bin, process.env['PATH'] ?? ''].join(delimiter);
  return { ...process.env, PATH: path, HOME: join(temp, 'home'), FAKE_CUE: cue, FAKE_CUE_TEXT: cueText };
}

/** This function starts the CLI in a folder, and it gives the output. */
function run(cwd: string, args: readonly string[], cue: FakeCue = 'works', cueText = ''): Run {
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args], { cwd, encoding: 'utf-8', env: environment(cue, cueText) });
  return { status, stdout, stderr };
}

/** The text of a dependencies.json. */
const deps = (...features: string[]): Record<string, string> => ({ 'dependencies.json': JSON.stringify({ dependencies: features }) });

/** The names of the features of the package, as the CLI writes them. */
const FEATURES = Object.keys((JSON.parse(readFileSync(join(root, 'features.json'), 'utf-8')) as { features: object }).features).join(', ');

const NEXT_STEPS = '\nNext steps:\n  1. Run: npx cue-config generate\n  2. Run: npm install\n\n';
const NO_CUE = 'Error: CUE is not installed.\nInstall from: https://cuelang.org/docs/install/\n';
const ok = (stdout: string): Run => ({ status: 0, stdout, stderr: '' });
const fails = (stderr: string, stdout = '', status = 1): Run => ({ status, stdout, stderr });

// The fake cue is a script with a "#!" line, which Windows does not start.
describe('the output of cue-config', { skip: process.platform === 'win32' }, () => {
  before(() => {
    temp = realpathSync(mkdtempSync(join(tmpdir(), 'cue-cli-')));
    bin = join(temp, 'bin');
    mkdirSync(bin);
    mkdirSync(join(temp, 'home'));
    writeFileSync(join(bin, 'cue'), FAKE_CUE);
    chmodSync(join(bin, 'cue'), 0o755);
  });
  after(() => rmSync(temp, { recursive: true, force: true }));

  it('writes the usage to stdout', () => {
    const help = run(project(), ['help']);
    assert.equal(help.status, 0);
    assert.equal(help.stderr, '');
    assert.match(help.stdout, /^Usage: cue-config <command> \[options\]\n\nCommands:\n/);
    assert.match(help.stdout, /validate-structure {10}# Validate project structure\n\n$/);
    for (const args of [[], ['--help'], ['-h']]) assert.deepEqual(run(project(), args), help);
    assert.deepEqual(run(project(), ['nope']), fails('Unknown command: nope\n', help.stdout));
  });

  it('writes the steps of init to stdout, and an unknown preset to stderr', () => {
    const dir = project();
    assert.deepEqual(run(dir, ['init']), ok(`Created dependencies.json with preset 'lib'\nCreated src/index.ts\n${NEXT_STEPS}`));
    assert.deepEqual(run(dir, ['init']), ok(`dependencies.json already exists (use --force to overwrite)\n${NEXT_STEPS}`));
    assert.deepEqual(run(dir, ['init', '--force', '--preset', 'app']), ok(`Created dependencies.json with preset 'app'\n${NEXT_STEPS}`));
    const unknown = run(dir, ['init', '--preset', 'nope']);
    assert.equal(unknown.status, 1);
    assert.equal(unknown.stdout, '');
    assert.match(unknown.stderr, /^Unknown preset: nope\nAvailable presets: lib, .*\n$/);
  });

  it('writes the result of add and remove to stdout, and each error to stderr', () => {
    const dir = project(deps('ts'));
    assert.deepEqual(run(dir, ['add', 'node']), ok("Added 'node' to dependencies.json\n"));
    assert.deepEqual(run(dir, ['add', 'node']), ok("Feature 'node' is already in dependencies\n"));
    assert.deepEqual(run(dir, ['remove', 'node']), ok("Removed 'node' from dependencies.json\n"));
    assert.deepEqual(run(dir, ['remove', 'node']), ok("Feature 'node' is not in dependencies\n"));
    assert.deepEqual(run(dir, ['add']), fails('Usage: cue-config add <feature>\n'));
    assert.deepEqual(run(dir, ['remove']), fails('Usage: cue-config remove <feature>\n'));
    assert.deepEqual(run(dir, ['add', 'nope']), fails(`Unknown feature: nope\nAvailable: ${FEATURES}\n`));
    assert.deepEqual(run(project(), ['remove', 'ts']), fails('No dependencies.json found\n'));
    const broken = project({ 'dependencies.json': '{}' });
    assert.deepEqual(run(broken, ['add', 'ts']), fails('dependencies.json must have a "dependencies" array\n'));
  });

  it('writes each generated file to stdout, and an unknown feature to stderr', () => {
    assert.deepEqual(
      run(project(deps('ts', 'nope')), ['generate']),
      {
        status: 0,
        stdout: 'Resolved features: ts, npm, git\nGenerated package.json\nGenerated tsconfig.json (extends ts.json)\nGenerated .gitignore\n',
        stderr: "Warning: Unknown feature 'nope'\n",
      },
    );
    const withTest = run(project(deps('test', 'cue')), ['generate']);
    assert.equal(withTest.status, 0);
    assert.match(withTest.stdout, /\nGenerated tsconfig\.test\.json \(extends tsconfig\.json and test\.json\)\n/);
    assert.match(withTest.stdout, /\nSetup cue\.mod\/\n$/);
    assert.deepEqual(run(project(), ['generate']), fails('No dependencies.json found. Run: npx cue-config init\n'));
  });

  it('writes a missing or failed cue to stderr', () => {
    const dir = project(deps('ts'));
    assert.deepEqual(run(dir, ['generate'], 'absent'), fails(NO_CUE));
    assert.deepEqual(run(dir, ['validate-manifest'], 'absent'), fails(NO_CUE));
    assert.deepEqual(
      run(dir, ['generate'], 'fails', 'values'),
      fails('CUE evaluation failed for package.json:\nsome: conflict values\n\n', 'Resolved features: ts, npm, git\n'),
    );
  });

  it('writes no token of the text of cue', () => {
    const token = `ghp_${'a1B2'.repeat(9)}`;
    const { stderr } = run(project(deps('ts')), ['generate'], 'fails', token);
    assert.match(stderr, /^CUE evaluation failed for package\.json:\nsome: conflict /);
    assert.ok(!stderr.includes(token), stderr);
  });

  it('writes the result of validate', () => {
    assert.deepEqual(run(project(deps('ts')), ['validate']), ok('Validation passed\n'));
    // With no cue, validate checks only the names of the features
    assert.deepEqual(run(project(deps('ts')), ['validate'], 'absent'), { status: 0, stdout: 'Validation passed\n', stderr: NO_CUE });
    assert.deepEqual(run(project(deps('ts')), ['validate'], 'fails'), fails('', '', 3));
    assert.deepEqual(run(project(deps('nope')), ['validate']), fails("Error: Unknown feature 'nope'\n"));
    assert.deepEqual(run(project(), ['validate']), fails('No dependencies.json found. Run: npx cue-config init\n'));
  });

  it('writes the result of validate-manifest', () => {
    const dir = project({ 'ecosystem.manifest.json': '{}' });
    const manifest = join(dir, 'ecosystem.manifest.json');
    assert.deepEqual(run(dir, ['validate-manifest']), ok(`Validating: ${manifest}\nManifest validation passed\n`));
    assert.deepEqual(run(dir, ['validate-manifest'], 'fails'), fails('Manifest validation failed\n', `Validating: ${manifest}\n`, 3));
    assert.deepEqual(run(dir, ['validate-manifest', '--path', 'nope.json']), fails(`Manifest not found: ${join(dir, 'nope.json')}\n`));
  });

  it('writes the errors and warnings of validate-structure to stdout', () => {
    const dir = project();
    const head = `Validating project structure: ${dir}\n`;
    assert.deepEqual(
      run(dir, ['validate-structure']),
      fails(
        '',
        `${head}Warning: ecosystem.manifest.json not found, using defaults\n\nErrors:\n` +
          ['package.json', 'tsconfig.json', 'dependencies.json', '.gitignore'].map((file) => `  - Missing required file: ${file}\n`).join('') +
          '  - Missing required directory: src/\n',
      ),
    );
    writeFileSync(join(dir, 'ecosystem.manifest.json'), JSON.stringify({ projectTemplate: { files: [], dirs: ['dist'] } }));
    assert.deepEqual(
      run(dir, ['validate-structure']),
      ok(
        `${head}Using projectTemplate from ecosystem.manifest.json\n\nWarnings:\n  - dist/ not found (run build first)\n` +
          'Structure validation passed\n',
      ),
    );
  });

  it('does its work when the reader of its output is gone', async () => {
    // For example "cue-config init | head -0": the pipe has no reader at the first write
    const dir = project();
    const child = spawn(process.execPath, [cli, 'init'], { cwd: dir, env: environment('works'), stdio: ['ignore', 'pipe', 'pipe'] });
    child.stdout.destroy();
    let stderr = '';
    child.stderr.setEncoding('utf-8').on('data', (text: string) => (stderr += text));
    const status = await new Promise((done) => child.on('close', done));
    assert.deepEqual({ status, stderr }, { status: 0, stderr: '' });
    assert.ok(existsSync(join(dir, 'src', 'index.ts')));
  });
});
