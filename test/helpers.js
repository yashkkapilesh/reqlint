import { createLinter } from '../src/index.js';

/** @type {Promise<Awaited<ReturnType<typeof createLinter>>> | null} */
let cached = null;

/** Linter with the recommended preset and no config file. */
export function recommended() {
  if (!cached) cached = createLinter({ useConfigFile: false });
  return cached;
}

/**
 * Rule IDs reported for a text.
 * @param {string} text
 * @param {string} [path]
 */
export async function ids(text, path = 'doc.md') {
  const linter = await recommended();
  return linter.lintText(text, path).messages.map((m) => m.ruleId);
}
