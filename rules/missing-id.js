/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ022',
  name: 'missing-id',
  category: 'traceability',
  description: 'Flags requirements without a unique ID (REQ-001, FR-12, NFR-3) in documents that use IDs.',
  severity: 'warn',
  appliesTo: ['requirement'],
  options: { onlyIfDocumentUsesIds: true },
  strictOptions: { onlyIfDocumentUsesIds: false },
  strictSeverity: 'error',
  docs: {
    rationale: 'Without IDs, requirements cannot be traced to tests, tickets or change requests, and reviewers cannot refer to them.',
    bad: ['- REQ-001: The system shall export invoices.\n- The system shall email invoices to the billing contact.'],
    good: ['- REQ-001: The system shall export invoices.\n- REQ-002: The system shall email invoices to the billing contact.'],
    fix: 'Prefix every requirement with a stable ID. Configure the ID format with "idPattern" in .reqlintrc.json.',
    references: ['ISO/IEC/IEEE 29148:2018 §5.2.8 traceability', 'INCOSE Guide to Writing Requirements, C14 Unique identifier'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  if (context.options.onlyIfDocumentUsesIds !== false && context.document.definitions.length === 0) return;
  for (const unit of context.units()) {
    if (unit.id) continue;
    if (!/\b(shall|must|should|will|may)\b/i.test(unit.clean)) continue;
    context.report({
      unit,
      index: 0,
      length: Math.min(unit.text.length, 40),
      message: 'Requirement has no ID',
      hint: 'Prefix it with the next free ID, e.g. "REQ-042: …".',
    });
  }
}
