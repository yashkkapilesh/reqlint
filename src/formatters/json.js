// ESLint-compatible JSON: an array of { filePath, messages, errorCount, warningCount }.
// filePath is relative to the working directory (keeps reports portable and free of local paths).

import { DOCS_BASE } from '../engine.js';
import { displayPath } from './util.js';

/** @type {import('./index.js').Formatter} */
export function json(results, ctx) {
  const data = results.map((r) => ({
    filePath: displayPath(ctx.cwd, r.filePath),
    messages: r.messages.map((m) => ({
      ...m,
      docsUrl: m.ruleId ? `${DOCS_BASE}${m.ruleId}.md` : undefined,
    })),
    errorCount: r.errorCount,
    warningCount: r.warningCount,
    fatalErrorCount: r.messages.filter((m) => m.fatal).length,
    stats: r.stats,
  }));
  return `${JSON.stringify(data, null, 2)}\n`;
}
