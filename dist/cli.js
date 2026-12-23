#!/usr/bin/env node
import { execSync, spawnSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createPrinter } from '@mark1russell7/text/print';
import { readFeatures, resolveFeatures as resolveManifestFeatures } from './features.js';
import { cueEvalArgs, cueFiles, cueTargets, dependenciesJsonText, generateFiles } from './core.js';
import { linkCuePackage, mergePackageJson, tsconfigPresetOf } from './generate.js';
// Constants
const __dirname = dirname(fileURLToPath(import.meta.url));
const packageRoot = resolve(__dirname, '..');
// The output for a person: the results go to stdout, and the errors go to stderr. The printer hides each token.
const print = createPrinter({ out: process.stdout, err: process.stderr });
// A reader can close its pipe early (`cue-config help | head -1`). The command then ends its work, with no stack trace.
for (const stream of [process.stdout, process.stderr])
    stream.on('error', () => { });
// ============================================================================
// Core Functions
// ============================================================================
function loadFeatures() {
    if (!existsSync(resolve(packageRoot, 'features.json'))) {
        print.error('Error: features.json not found in package');
        process.exit(1);
    }
    return readFeatures();
}
function loadDependencies(projectPath = '.') {
    const depsPath = resolve(projectPath, 'dependencies.json');
    if (!existsSync(depsPath)) {
        return null;
    }
    const content = JSON.parse(readFileSync(depsPath, 'utf-8'));
    if (Array.isArray(content)) {
        return content;
    }
    if (content.dependencies && Array.isArray(content.dependencies)) {
        return content.dependencies;
    }
    print.error('dependencies.json must have a "dependencies" array');
    process.exit(1);
}
function saveDependencies(deps, projectPath = '.') {
    writeFileSync(resolve(projectPath, 'dependencies.json'), dependenciesJsonText(deps));
}
function loadPackageJson(projectPath = '.') {
    const pkgPath = resolve(projectPath, 'package.json');
    if (!existsSync(pkgPath)) {
        return null;
    }
    return JSON.parse(readFileSync(pkgPath, 'utf-8'));
}
// Flood-fill resolve all transitive dependencies
function resolveFeatures(requested, manifest) {
    return resolveManifestFeatures(requested, manifest, (feature) => {
        print.error(`Warning: Unknown feature '${feature}'`);
    });
}
// ============================================================================
// CUE Evaluation
// ============================================================================
function checkCue() {
    try {
        execSync('cue version', { stdio: 'ignore' });
        return true;
    }
    catch {
        print.error('Error: CUE is not installed.');
        print.error('Install from: https://cuelang.org/docs/install/');
        return false;
    }
}
// The output of `cue eval` for the CUE files of the resolved features (core.ts gives the files and the arguments)
function evalCue(resolvedFeatures, target, what) {
    const configDir = resolve(packageRoot, cueTargets[target].dir);
    const files = cueFiles(resolvedFeatures, target, (file) => existsSync(resolve(configDir, file)));
    const result = spawnSync('cue', cueEvalArgs(files, target), {
        cwd: configDir,
        encoding: 'utf-8',
        stdio: ['inherit', 'pipe', 'pipe'],
    });
    if (result.status !== 0) {
        print.error(`CUE evaluation failed for ${what}:`);
        print.error(result.stderr);
        process.exit(1);
    }
    return JSON.parse(result.stdout);
}
// The package.json of CUE, merged with the existing package.json
function generatePackageJson(resolvedFeatures, existingPkg) {
    return mergePackageJson(evalCue(resolvedFeatures, 'package', 'package.json'), existingPkg);
}
// ============================================================================
// Commands
// ============================================================================
function usage() {
    print.line(`Usage: cue-config <command> [options]

Commands:
  init [--preset NAME]     Initialize dependencies.json
  add <feature>            Add a feature to dependencies.json
  remove <feature>         Remove a feature from dependencies.json
  generate                 Generate package.json, tsconfig.json, .gitignore
                           (and tsconfig.test.json with the test feature)
  validate                 Validate dependencies.json
  validate-manifest        Validate ecosystem.manifest.json against schema
  validate-structure       Validate project folder structure

Presets: lib, react-lib, app
Features: git, npm, ts, node, node-cjs, react, vite, vite-react, cue, vitest, test
  (test is opt-in: tsconfig.test.json and a typecheck script that type-checks the tests)

Examples:
  cue-config init                        # Initialize with default 'lib' preset
  cue-config init --preset react-lib     # Initialize React library
  cue-config add node                    # Add node feature
  cue-config remove vite                 # Remove vite feature
  cue-config generate                    # Generate all configs
  cue-config validate-manifest           # Validate ecosystem manifest
  cue-config validate-structure          # Validate project structure
`);
}
function parseArgs(args, flagsWithValues = []) {
    const result = { _: [] };
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg?.startsWith('--')) {
            const flag = arg.slice(2);
            const nextArg = args[i + 1];
            if (flagsWithValues.includes(flag) && nextArg && !nextArg.startsWith('--')) {
                result[flag] = nextArg;
                i++;
            }
            else {
                result[flag] = true;
            }
        }
        else if (arg) {
            result._.push(arg);
        }
    }
    return result;
}
function init(args) {
    const manifest = loadFeatures();
    const parsed = parseArgs(args, ['preset']);
    const presetName = typeof parsed['preset'] === 'string' ? parsed['preset'] : 'lib';
    const preset = Object.hasOwn(manifest.presets, presetName) ? manifest.presets[presetName] : undefined;
    if (!preset) {
        print.error(`Unknown preset: ${presetName}`);
        print.error(`Available presets: ${Object.keys(manifest.presets).join(', ')}`);
        process.exit(1);
    }
    if (existsSync('dependencies.json') && !parsed['force']) {
        print.line('dependencies.json already exists (use --force to overwrite)');
    }
    else {
        saveDependencies(preset);
        print.line(`Created dependencies.json with preset '${presetName}'`);
    }
    if (!existsSync('src')) {
        mkdirSync('src', { recursive: true });
    }
    if (!existsSync('src/index.ts')) {
        writeFileSync('src/index.ts', '// Entry point\nexport {};\n');
        print.line('Created src/index.ts');
    }
    print.line(`
Next steps:
  1. Run: npx cue-config generate
  2. Run: npm install
`);
}
function add(args) {
    const feature = args[0];
    if (!feature) {
        print.error('Usage: cue-config add <feature>');
        process.exit(1);
    }
    const manifest = loadFeatures();
    if (!Object.hasOwn(manifest.features, feature)) {
        print.error(`Unknown feature: ${feature}`);
        print.error(`Available: ${Object.keys(manifest.features).join(', ')}`);
        process.exit(1);
    }
    const deps = loadDependencies() ?? [];
    if (deps.includes(feature)) {
        print.line(`Feature '${feature}' is already in dependencies`);
        return;
    }
    deps.push(feature);
    saveDependencies(deps);
    print.line(`Added '${feature}' to dependencies.json`);
}
function remove(args) {
    const feature = args[0];
    if (!feature) {
        print.error('Usage: cue-config remove <feature>');
        process.exit(1);
    }
    const deps = loadDependencies();
    if (!deps) {
        print.error('No dependencies.json found');
        process.exit(1);
    }
    const idx = deps.indexOf(feature);
    if (idx === -1) {
        print.line(`Feature '${feature}' is not in dependencies`);
        return;
    }
    deps.splice(idx, 1);
    saveDependencies(deps);
    print.line(`Removed '${feature}' from dependencies.json`);
}
function generate() {
    if (!checkCue())
        process.exit(1);
    const manifest = loadFeatures();
    const deps = loadDependencies();
    if (!deps) {
        print.error('No dependencies.json found. Run: npx cue-config init');
        process.exit(1);
    }
    const resolvedFeatures = resolveFeatures(deps, manifest);
    print.line(`Resolved features: ${resolvedFeatures.join(', ')}`);
    const existingPkg = loadPackageJson();
    // package.json and .gitignore via CUE, tsconfig.json (ts feature) and tsconfig.test.json (test feature).
    // core.ts makes the text of each file, so the site of the package gives the same files.
    const cue = {
        packageJson: evalCue(resolvedFeatures, 'package', 'package.json'),
        patterns: evalCue(resolvedFeatures, 'ignore', '.gitignore'),
    };
    for (const [fileName, content] of Object.entries(generateFiles(resolvedFeatures, cue, existingPkg))) {
        writeFileSync(fileName, content);
        if (fileName === 'tsconfig.json')
            print.line(`Generated ${fileName} (extends ${tsconfigPresetOf(resolvedFeatures)}.json)`);
        else if (fileName === 'tsconfig.test.json')
            print.line(`Generated ${fileName} (extends tsconfig.json and test.json)`);
        else
            print.line(`Generated ${fileName}`);
    }
    // Setup CUE module if cue feature is present
    if (resolvedFeatures.includes('cue')) {
        setupCueMod();
        print.line('Setup cue.mod/');
    }
}
function validate() {
    const deps = loadDependencies();
    if (!deps) {
        print.error('No dependencies.json found. Run: npx cue-config init');
        process.exit(1);
    }
    const manifest = loadFeatures();
    for (const feature of deps) {
        if (!Object.hasOwn(manifest.features, feature)) {
            print.error(`Error: Unknown feature '${feature}'`);
            process.exit(1);
        }
    }
    if (checkCue()) {
        const schemaPath = resolve(packageRoot, 'dependencies/schema.cue');
        if (existsSync(schemaPath)) {
            const result = spawnSync('cue', ['vet', '-d', '#Dependencies', schemaPath, 'dependencies.json'], {
                stdio: 'inherit',
            });
            if (result.status !== 0) {
                process.exit(result.status ?? 1);
            }
        }
    }
    print.line('Validation passed');
}
function setupCueMod() {
    if (!existsSync('cue.mod')) {
        mkdirSync('cue.mod', { recursive: true });
    }
    writeFileSync('cue.mod/module.cue', `module: "project.local"
language: {
\tversion: "v0.15.1"
}
`);
    // A junction on Windows (no admin rights needed), a symbolic link elsewhere. A stale link is made again.
    linkCuePackage('cue.mod/pkg/mark1russell7.cue', packageRoot);
}
// Validate ecosystem manifest against CUE schema
function validateManifest(args) {
    if (!checkCue())
        process.exit(1);
    const parsed = parseArgs(args, ['path']);
    const manifestPath = typeof parsed['path'] === 'string'
        ? resolve(parsed['path'])
        : resolve(process.cwd(), 'ecosystem.manifest.json');
    if (!existsSync(manifestPath)) {
        print.error(`Manifest not found: ${manifestPath}`);
        process.exit(1);
    }
    const schemaPath = resolve(packageRoot, 'ecosystem/schema.cue');
    if (!existsSync(schemaPath)) {
        print.error('Ecosystem schema not found in package');
        process.exit(1);
    }
    print.line(`Validating: ${manifestPath}`);
    const result = spawnSync('cue', ['vet', '-d', '#EcosystemManifest', schemaPath, manifestPath], {
        stdio: 'inherit',
    });
    if (result.status !== 0) {
        print.error('Manifest validation failed');
        process.exit(result.status ?? 1);
    }
    print.line('Manifest validation passed');
}
// Find and load ecosystem manifest
function loadEcosystemManifest() {
    // Try common locations
    const homeDir = process.env['HOME'] ?? process.env['USERPROFILE'] ?? '';
    const locations = [
        resolve(homeDir, 'git', 'ecosystem', 'ecosystem.manifest.json'),
        resolve(process.cwd(), '..', 'ecosystem', 'ecosystem.manifest.json'),
        resolve(process.cwd(), 'ecosystem.manifest.json'),
    ];
    for (const loc of locations) {
        if (existsSync(loc)) {
            try {
                return JSON.parse(readFileSync(loc, 'utf-8'));
            }
            catch {
                continue;
            }
        }
    }
    return null;
}
// Validate project folder structure (reads template from ecosystem manifest)
function validateStructure(args) {
    const parsed = parseArgs(args, ['path']);
    const projectPath = typeof parsed['path'] === 'string'
        ? resolve(parsed['path'])
        : process.cwd();
    print.line(`Validating project structure: ${projectPath}`);
    // Load template from ecosystem manifest (single source of truth)
    const manifest = loadEcosystemManifest();
    let requiredFiles;
    let requiredDirs;
    if (manifest?.projectTemplate) {
        requiredFiles = manifest.projectTemplate.files;
        requiredDirs = manifest.projectTemplate.dirs;
        print.line('Using projectTemplate from ecosystem.manifest.json');
    }
    else {
        // Fallback defaults (should rarely be used)
        print.line('Warning: ecosystem.manifest.json not found, using defaults');
        requiredFiles = ['package.json', 'tsconfig.json', 'dependencies.json', '.gitignore'];
        requiredDirs = ['src'];
    }
    const errors = [];
    const warnings = [];
    // Check required files
    for (const file of requiredFiles) {
        const filePath = resolve(projectPath, file);
        if (!existsSync(filePath)) {
            errors.push(`Missing required file: ${file}`);
        }
    }
    // Check required directories
    for (const dir of requiredDirs) {
        // Skip 'dist' as required - it's created on build
        if (dir === 'dist') {
            const dirPath = resolve(projectPath, dir);
            if (!existsSync(dirPath)) {
                warnings.push('dist/ not found (run build first)');
            }
            continue;
        }
        const dirPath = resolve(projectPath, dir);
        if (!existsSync(dirPath)) {
            errors.push(`Missing required directory: ${dir}/`);
        }
    }
    // Print results
    if (warnings.length > 0) {
        print.line('\nWarnings:');
        for (const w of warnings) {
            print.line(`  - ${w}`);
        }
    }
    if (errors.length > 0) {
        print.line('\nErrors:');
        for (const e of errors) {
            print.line(`  - ${e}`);
        }
        process.exit(1);
    }
    print.line('Structure validation passed');
}
// Self-generate for dogfooding
function selfGenerate() {
    if (!checkCue())
        process.exit(1);
    const manifest = loadFeatures();
    const deps = loadDependencies(packageRoot);
    if (!deps) {
        print.error('No dependencies.json found in package root');
        process.exit(1);
    }
    const resolvedFeatures = resolveFeatures(deps, manifest);
    print.line(`Self-generate: resolved features: ${resolvedFeatures.join(', ')}`);
    const existingPkg = loadPackageJson(packageRoot);
    const packageJson = generatePackageJson(resolvedFeatures, existingPkg);
    const outputPath = resolve(packageRoot, 'package.json');
    writeFileSync(outputPath, JSON.stringify(packageJson, null, 2) + '\n');
    print.line(`Generated ${outputPath}`);
}
// ============================================================================
// Main
// ============================================================================
const args = process.argv.slice(2);
const command = args[0];
switch (command) {
    case 'init':
        init(args.slice(1));
        break;
    case 'add':
        add(args.slice(1));
        break;
    case 'remove':
        remove(args.slice(1));
        break;
    case 'generate':
        generate();
        break;
    case 'validate':
        validate();
        break;
    case 'validate-manifest':
        validateManifest(args.slice(1));
        break;
    case 'validate-structure':
        validateStructure(args.slice(1));
        break;
    case 'self-generate':
        selfGenerate();
        break;
    case 'help':
    case '--help':
    case '-h':
    case undefined:
        usage();
        break;
    default:
        print.error(`Unknown command: ${command}`);
        usage();
        process.exit(1);
}
//# sourceMappingURL=cli.js.map