const START_RE = /^\s*(it|they|them|he|she)\b/i;
const DEMONSTRATIVE_RE = /^\s*(this|that|these|those)\s+(shall|must|should|will|may|can|is|are|was|were|has|have|means|requires|allows)\b/i;
const MID_RE = /\b(it|its|they|them|their)\b/gi;
const NOUN_RE = /\b(?:the|a|an)\s+([a-z][\w-]*)/gi;

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ011',
  name: 'ambiguous-pronoun',
  category: 'clarity',
  description: 'Flags pronouns (it, they, this) whose referent is unclear.',
  severity: 'warn',
  appliesTo: ['requirement', 'criterion'],
  docs: {
    rationale:
      'Requirements are read out of context: in a test case, a Jira ticket or a traceability matrix. A pronoun that points to "the file" or "the archive" two lines up becomes a guess.',
    bad: ['- The system shall send the file to the archive after it is validated.'],
    good: ['- The system shall send the file to the archive after the file passes validation.'],
    fix: 'Repeat the noun instead of using the pronoun.',
    references: ['INCOSE Guide to Writing Requirements, R24 Avoid pronouns'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  for (const unit of context.units()) {
    const body = unit.clean.slice(unit.bodyOffset);
    const start = body.match(START_RE) || body.match(DEMONSTRATIVE_RE);
    if (start) {
      const lead = body.length - body.trimStart().length;
      context.report({
        unit,
        index: unit.bodyOffset + lead,
        length: start[1].length,
        message: `Requirement starts with the pronoun "${start[1]}"`,
        hint: `Replace "${start[1]}" with the noun it refers to; each requirement must stand alone.`,
      });
      continue;
    }
    for (const m of unit.clean.matchAll(MID_RE)) {
      const idx = m.index ?? 0;
      const nouns = new Set([...unit.clean.slice(0, idx).matchAll(NOUN_RE)].map((n) => n[1].toLowerCase()));
      if (nouns.size < 2) continue;
      context.report({
        unit,
        index: idx,
        length: m[0].length,
        message: `Ambiguous pronoun "${m[0]}": the requirement names ${nouns.size} things it could refer to`,
        hint: `Replace "${m[0]}" with the noun it refers to.`,
      });
      break;
    }
  }
}
