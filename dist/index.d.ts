/**
 * The library entry point of `@mark1russell7/cue`.
 *
 * Most users run the `cue-config` CLI. This entry point gives the same feature data to code: the
 * features and presets of `features.json`, the resolution of the features that a project needs,
 * and the paths of the configuration files in the package. It also gives the core of `generate`
 * (`core.ts`). The entry point `@mark1russell7/cue/core` gives only that core, with no Node.js module.
 */
import { type FeaturesManifest } from './core.js';
import { packageRoot, readFeatures } from './features.js';
export { packageRoot, readFeatures };
export * from './core.js';
/**
 * The names of the tsconfig presets in `ts/config` (for `"extends": "@mark1russell7/cue/ts/config/<name>.json"`).
 * `test` is not a full config: `tsconfig.test.json` extends `tsconfig.json` and then `test.json`.
 */
export declare const tsconfigPresets: readonly ['base', 'esm', 'cjs', 'lib', 'ts', 'node', 'node-cjs', 'vite', 'react', 'test'];
/** One name of `tsconfigPresets`. */
export type TsconfigPreset = (typeof tsconfigPresets)[number];
/**
 * This function gives the absolute path of a tsconfig preset of the package.
 *
 * @param name - The name of the tsconfig preset, for example `lib`.
 */
export declare function tsconfigPresetPath(name: TsconfigPreset): string;
/**
 * This function gives the features of a preset (for example `lib`) with all the features that
 * they need. It throws for an unknown preset.
 *
 * @param preset - The name of the preset, for example `lib`.
 * @param manifest - The content of `features.json`. The default is the file of the package.
 */
export declare function presetFeatures(preset: string, manifest?: FeaturesManifest): string[];
//# sourceMappingURL=index.d.ts.map