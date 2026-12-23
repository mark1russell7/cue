/**
 * The core of `cue-config generate`, with no Node.js module. Thus a browser can use it too.
 *
 * The CLI and the site of the package use this module. The module resolves the features, gives the
 * CUE files and the arguments of `cue eval`, and makes the text of each generated file from the
 * output of CUE. Only the CLI starts CUE and writes the files.
 */
/** One feature: the other features that it needs. */
export interface Feature {
    /** The names of the other features that this feature needs. */
    dependencies: string[];
}
/** The content of `features.json`. */
export interface FeaturesManifest {
    /** The features, by name. */
    features: Record<string, Feature>;
    /** The presets, by name. Each preset is the list of its features. */
    presets: Record<string, string[]>;
}
/**
 * This function gives the requested features and all the features that they need (a flood
 * fill). `onUnknown` gets each requested name that is not an own key of `manifest.features`,
 * for example `constructor` or `toString` of the prototype.
 *
 * @param requested - The names of the features that the project asks for.
 * @param manifest - The content of `features.json`: the features and the presets.
 * @param onUnknown - The function that gets each requested name that is not a feature.
 */
export declare function resolveFeatures(requested: readonly string[], manifest: FeaturesManifest, onUnknown?: (feature: string) => void): string[];
/** The two outputs of CUE: `package` gives `package.json`, and `ignore` gives `.gitignore`. */
export type CueTarget = 'package' | 'ignore';
/** The folder of the CUE files of a target in the package, and the CUE expression that `cue eval` gives. */
export declare const cueTargets: Readonly<Record<CueTarget, {
    readonly dir: string;
    readonly expression: string;
}>>;
/**
 * This function gives the CUE field name of a feature (`vite-react` is `viteReact`, `node-cjs` is `nodeCjs`).
 *
 * @param feature - The name of a feature, for example `vite-react`.
 */
export declare function featureToFieldName(feature: string): string;
/**
 * This function gives the name of the CUE file of a feature in the folder of a target.
 *
 * @param feature - The name of a feature, for example `vite-react`.
 * @param target - The output of CUE that the file is for: `package` or `ignore`.
 */
export declare function cueFileOf(feature: string, target: CueTarget): string;
/**
 * This function gives the CUE files that `generate` evaluates for the resolved features: `base.cue`,
 * then the file of each feature that has one. `has` tells if the folder of the target has a file.
 *
 * @param resolvedFeatures - The names of the features, with all the features that they need.
 * @param target - The output of CUE that the files are for: `package` or `ignore`.
 * @param has - The function that tells if the folder of the target has a file.
 */
export declare function cueFiles(resolvedFeatures: readonly string[], target: CueTarget, has: (file: string) => boolean): string[];
/**
 * This function gives the arguments of `cue eval` for the CUE files of a target. CUE starts in the folder of the target.
 *
 * @param files - The names of the CUE files, from `cueFiles`.
 * @param target - The output of CUE that the command gives: `package` or `ignore`.
 */
export declare function cueEvalArgs(files: readonly string[], target: CueTarget): string[];
/** A `package.json`, as JSON. */
export interface PackageJson {
    /** The address of the JSON Schema of the file. An editor uses it to check the file. */
    $schema?: string;
    /** The name of the package. */
    name?: string;
    /** The version of the package, as `MAJOR.MINOR.PATCH`. */
    version?: string;
    /** Each other field of the file. */
    [key: string]: unknown;
}
/**
 * This function merges the `package.json` that CUE generated into the existing `package.json`
 * of a project. The result starts with `$schema`.
 *
 * @param generated - The `package.json` that CUE gave.
 * @param existingPkg - The `package.json` of the project, or null when the project has none.
 */
export declare function mergePackageJson(generated: PackageJson, existingPkg: PackageJson | null): PackageJson;
/**
 * This function gives the name of the tsconfig preset of the features (`ts` when no other one applies).
 *
 * @param resolvedFeatures - The names of the features, with all the features that they need.
 */
export declare function tsconfigPresetOf(resolvedFeatures: readonly string[]): string;
/**
 * This function gives the tsconfig files that `generate` writes for the resolved features, by file
 * name. Without the `ts` feature, it gives no file. The `test` feature (opt-in) adds
 * `tsconfig.test.json`: it extends `tsconfig.json` and the preset `test.json`, which includes the
 * tests and emits nothing.
 *
 * @param resolvedFeatures - The names of the features, with all the features that they need.
 */
export declare function generateTsconfigFiles(resolvedFeatures: readonly string[]): Record<string, string>;
/**
 * This function gives the text of the `.gitignore` for the patterns that CUE gave.
 *
 * @param patterns - The patterns of the `.gitignore`, one for each line.
 */
export declare function gitignoreText(patterns: readonly string[]): string;
/**
 * This function gives the text of the `dependencies.json` that `init` and `add` write for the requested features.
 *
 * @param dependencies - The names of the features that the project asks for.
 */
export declare function dependenciesJsonText(dependencies: readonly string[]): string;
/** The output of CUE for one set of features: the `package.json` (`output`) and the `.gitignore` patterns (`patterns`). */
export interface CueOutput {
    /** The `package.json` that CUE gave (`output`). */
    packageJson: PackageJson;
    /** The patterns of the `.gitignore` that CUE gave (`patterns`). */
    patterns: readonly string[];
}
/**
 * This function gives the files that `generate` writes, by file name, in the sequence of the CLI:
 * `package.json`, the tsconfig files, then `.gitignore`.
 *
 * @param resolvedFeatures - The names of the features, with all the features that they need.
 * @param cue - The output of CUE for the features.
 * @param existingPkg - The `package.json` of the project, or null when the project has none.
 */
export declare function generateFiles(resolvedFeatures: readonly string[], cue: CueOutput, existingPkg: PackageJson | null): Record<string, string>;
//# sourceMappingURL=core.d.ts.map