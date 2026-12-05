// SARIF 2.1.0 for GitHub code scanning (findings appear inline on pull requests).

import { DOCS_BASE } from '../engine.js';
import { displayPath } from './util.js';

/** @type {import('./index.js').Formatter} */
export function sarif(results, ctx) {
  const rules = ctx.rules.map((r) => ({
    id: r.meta.id,
    name: r.meta.name
      .split('-')
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(''),
    shortDescription: { text: `${r.meta.name}: ${r.meta.description}` },
    fullDescription: { text: r.meta.docs.rationale },
    helpUri: `${DOCS_BASE}${r.meta.id}.md`,
    help: {
      text: `${r.meta.docs.rationale}\n\nFix: ${r.meta.docs.fix || ''}`,
      markdown: `${r.meta.docs.rationale}\n\n**Fix:** ${r.meta.docs.fix || ''}\n\n[Rule documentation](${DOCS_BASE}${r.meta.id}.md)`,
    },
    defaultConfiguration: { level: r.meta.severity === 'error' ? 'error' : r.meta.severity === 'off' ? 'none' : 'warning' },
    properties: { category: r.meta.category, tags: ['requirements', r.meta.category] },
  }));
  const index = new Map(rules.map((r, i) => [r.id, i]));
  const out = [];
  for (const r of results) {
    const uri = displayPath(ctx.cwd, r.filePath);
    for (const m of r.messages) {
      const region = { startLine: m.line, startColumn: m.column };
      if (m.endLine >= m.line) Object.assign(region, { endLine: m.endLine, endColumn: Math.max(m.endColumn, m.endLine === m.line ? m.column + 1 : 1) });
      /** @type {Record<string, any>} */
      const res = {
        ruleId: m.ruleId || 'reqlint-fatal',
        level: m.severity === 2 ? 'error' : 'warning',
        message: { text: m.hint ? `${m.message}. ${m.hint}` : m.message },
        locations: [{ physicalLocation: { artifactLocation: { uri, uriBaseId: '%SRCROOT%' }, region } }],
        partialFingerprints: { reqlintLocation: `${uri}:${m.ruleId}:${m.line}:${m.column}` },
      };
      if (m.ruleId && index.has(m.ruleId)) res.ruleIndex = index.get(m.ruleId);
      if (m.fix) {
        res.fixes = [
          {
            description: { text: 'Deterministic rewrite suggested by reqlint' },
            artifactChanges: [
              {
                artifactLocation: { uri, uriBaseId: '%SRCROOT%' },
                replacements: [
                  {
                    deletedRegion: { startLine: m.fix.line, startColumn: m.fix.column, endLine: m.fix.endLine, endColumn: m.fix.endColumn },
                    insertedContent: { text: m.fix.text },
                  },
                ],
              },
            ],
          },
        ];
      }
      out.push(res);
    }
  }
  const log = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'reqlint',
            semanticVersion: ctx.version,
            informationUri: 'https://github.com/yashkkapilesh/reqlint',
            rules,
          },
        },
        originalUriBaseIds: { '%SRCROOT%': { description: { text: 'Repository root' } } },
        results: out,
      },
    ],
  };
  return `${JSON.stringify(log, null, 2)}\n`;
}
