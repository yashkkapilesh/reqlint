import { idPrefix } from '../src/engine.js';

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ024',
  name: 'dangling-reference',
  category: 'traceability',
  description: 'Flags references to requirement IDs, numbered sections or #anchors that do not exist.',
  severity: 'error',
  options: { requireKnownPrefix: true, ignore: [] },
  docs: {
    rationale: 'A reference to a requirement or section that does not exist usually means something was renumbered or deleted, so the referring requirement is now incomplete.',
    bad: ['## 1 Scope\n\n- REQ-001: The system shall export invoices in the format defined in section 4.\n- REQ-002: The system shall email the export described in REQ-009.'],
    good: ['## 1 Scope\n\n## 2 Formats\n\n- REQ-001: The system shall export invoices in the format defined in section 2.\n- REQ-002: The system shall email the export described in REQ-001.'],
    fix: 'Point the reference at an existing ID or section, or add the missing definition. Lint all related files together so cross-file references resolve.',
    references: ['ISO/IEC/IEEE 29148:2018 §5.2.8 traceability'],
  },
};

/**
 * @param {string} pattern glob-like pattern with *
 */
function toRe(pattern) {
  return new RegExp(`^${pattern.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`, 'i');
}

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const doc = context.document;
  const ignore = /** @type {string[]} */ (context.options.ignore || []).map(toRe);
  const numbered = doc.headings.filter((h) => h.number).map((h) => h.number);
  const slugs = new Set(doc.headings.map((h) => h.slug));
  for (const ref of doc.references) {
    if (ignore.some((re) => re.test(ref.target))) continue;
    let message = '';
    if (ref.kind === 'id') {
      if (context.project.definedIds.has(ref.target)) continue;
      if (context.options.requireKnownPrefix !== false && !context.project.idPrefixes.has(idPrefix(ref.target))) continue;
      message = `Reference to undefined requirement "${ref.target}"`;
    } else if (ref.kind === 'section') {
      if (!numbered.length || numbered.includes(ref.target)) continue;
      message = `Reference to missing section ${ref.target}`;
    } else {
      const t = decodeURIComponent(ref.target).toLowerCase();
      if (slugs.has(t) || doc.source.includes(`id="${ref.target}"`) || doc.source.includes(`name="${ref.target}"`)) continue;
      message = `Link to missing anchor "#${ref.target}"`;
    }
    context.report({
      line: ref.line,
      column: ref.column,
      endLine: ref.line,
      endColumn: ref.column + ref.length,
      message,
      hint: 'Update the reference to an existing ID/section, or lint the file that defines it in the same run.',
    });
  }
}
