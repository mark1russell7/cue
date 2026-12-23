/**
 * The field text of the public functions and records. A tool that is made from the types of the
 * package shows these texts to its user, so a field with no text makes a tool that nobody can use.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const read = (file: string): string => readFileSync(fileURLToPath(new URL(`../src/${file}`, import.meta.url)), 'utf-8');

/** The names of the parameters of a function, from the text between its brackets. */
function parametersOf(list: string): string[] {
  return [...list.matchAll(/(?:^|,)\s*(\w+)\??:/g)].map((match) => match[1]!);
}

/** One public function with its doc comment: the comment, the name and the parameters. */
const FUNCTIONS = /\/\*\*((?:(?!\*\/)[\s\S])*)\*\/\nexport function (\w+)\(([\s\S]*?)\n?\): /g;

/** The parameters of the public functions of a file with no `@param` text, as `<function>.<parameter>`. */
function parametersWithoutText(source: string): string[] {
  const missing: string[] = [];
  for (const [, comment, name, list] of source.matchAll(FUNCTIONS)) {
    for (const parameter of parametersOf(list!.replaceAll(/\([^)]*\) => \w+(?: = \(\) => \{\})?/g, 'unknown'))) {
      if (!new RegExp(`@param ${parameter} - \\S`).test(comment!)) missing.push(`${name}.${parameter}`);
    }
  }
  return missing;
}

/** The properties of the public interfaces of a file with no doc comment, as `<interface>.<property>`. */
function propertiesWithoutText(source: string): string[] {
  const missing: string[] = [];
  for (const [, name, body] of source.matchAll(/export interface (\w+) \{\n([\s\S]*?)\n\}/g)) {
    const lines = body!.split('\n');
    lines.forEach((line, index) => {
      const property = /^ {2}([\w$]+)\??:/.exec(line)?.[1];
      if (property !== undefined && !lines[index - 1]?.trimEnd().endsWith('*/')) missing.push(`${name}.${property}`);
    });
  }
  return missing;
}

for (const file of ['core.ts', 'index.ts']) {
  test(`each parameter of the public functions of ${file} has a text`, () => {
    const source = read(file);
    // the check reads each public function, and not only a part of them
    assert.equal([...source.matchAll(FUNCTIONS)].length, [...source.matchAll(/^export function /gm)].length);
    assert.deepEqual(parametersWithoutText(source), []);
  });

  test(`each property of the public records of ${file} has a text`, () => {
    assert.deepEqual(propertiesWithoutText(read(file)), []);
  });
}
