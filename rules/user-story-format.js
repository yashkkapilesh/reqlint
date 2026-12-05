/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ019',
  name: 'user-story-format',
  category: 'stories',
  description: 'Checks stories follow "As a <role>, I want <goal>, so that <benefit>".',
  severity: 'warn',
  options: { requireBenefit: true, genericRoles: [] },
  strictOptions: { genericRoles: ['user', 'users', 'person', 'someone'] },
  docs: {
    rationale:
      'The three parts carry the who, what and why. The "so that" clause is the one most often dropped, and it is the one that lets the team find a cheaper solution.',
    bad: ['### Story: Export invoices\n\nAs a finance analyst, I want to export invoices to CSV.'],
    good: ['### Story: Export invoices\n\nAs a finance analyst, I want to export invoices to CSV, so that I can reconcile them in the ledger.'],
    fix: 'Rewrite as "As a <specific role>, I want <capability>, so that <benefit>."',
    references: ['Connextra story template (2001)', 'Cohn, User Stories Applied (2004)'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const generic = /** @type {string[]} */ (context.options.genericRoles || []).map((r) => r.toLowerCase());
  const template = 'As a <specific role>, I want <capability>, so that <benefit>.';
  for (const story of context.document.stories) {
    const s = story.statement;
    if (!s) {
      context.report({
        line: story.line,
        column: story.column,
        message: `Story "${story.title.slice(0, 60)}" has no "As a …, I want …, so that …" statement`,
        hint: `Add a statement: "${template}"`,
      });
      continue;
    }
    const body = s.text.slice(s.bodyOffset);
    const missing = [];
    const role = body.match(/^[\s*_]*as\s+an?\s+([^,]+?)(?=,|\s+I\b)/i);
    if (!role) missing.push('role ("As a <role>")');
    if (!/\bI\s+(?:want|need|would like|can|am able|should be able)\b/i.test(body)) missing.push('goal ("I want …")');
    if (context.options.requireBenefit !== false && !/\bso\s+that\b|\bin order to\b/i.test(body)) missing.push('benefit ("so that …")');
    if (missing.length) {
      context.report({
        unit: s,
        index: 0,
        length: 0,
        message: `User story is missing its ${missing.join(' and ')}`,
        hint: `Use "${template}"`,
      });
    }
    if (role && generic.includes(role[1].trim().toLowerCase())) {
      const idx = s.text.toLowerCase().indexOf(role[1].toLowerCase(), s.bodyOffset);
      context.report({
        unit: s,
        index: idx,
        length: role[1].length,
        message: `Generic role "${role[1].trim()}"; name the persona`,
        hint: 'Use a specific persona, e.g. "returning customer", "warehouse supervisor", "billing admin".',
      });
    }
  }
}
