import { relative } from 'node:path';

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ023',
  name: 'duplicate-id',
  category: 'traceability',
  description: 'Flags requirement IDs that are defined more than once across all linted files.',
  severity: 'error',
  docs: {
    rationale: 'Duplicate IDs break traceability: test results, tickets and change requests end up attached to the wrong requirement.',
    bad: ['- REQ-001: The system shall export invoices.\n- REQ-001: The system shall email invoices to the billing contact.'],
    good: ['- REQ-001: The system shall export invoices.\n- REQ-002: The system shall email invoices to the billing contact.'],
    fix: 'Renumber the later definition. Never reuse IDs, even for deleted requirements.',
    references: ['ISO/IEC/IEEE 29148:2018 §5.2.8', 'INCOSE Guide to Writing Requirements, C14'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const path = context.document.path;
  for (const d of context.document.definitions) {
    const list = context.project.definitions.get(d.id) || [];
    if (list.length < 2) continue;
    const first = list[0];
    if (first.path === path && first.line === d.line && first.column === d.column) continue;
    const where = first.path === path ? `line ${first.line}` : `${relative(process.cwd(), first.path) || first.path}:${first.line}`;
    context.report({
      line: d.line,
      column: d.column,
      endLine: d.line,
      endColumn: d.column + d.id.length,
      message: `Duplicate requirement ID "${d.id}" (first defined at ${where})`,
      hint: 'Give this requirement the next unused ID.',
    });
  }
}
