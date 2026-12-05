const ORDER = { Given: 0, When: 1, Then: 2 };

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ025',
  name: 'gherkin-structure',
  category: 'structure',
  description: 'Checks Given/When/Then scenarios: steps in order, a When and a Then present, no leading And/But, Background only uses Given.',
  severity: 'error',
  options: { requireWhen: true, allowMultipleWhen: false },
  docs: {
    rationale:
      'Given sets up context, When is the single action under test, Then is the observable outcome. Out-of-order or missing steps produce scenarios that test nothing, or several things at once.',
    bad: ['```gherkin\nScenario: Reset password\n  Then a reset email is sent\n  When the user requests a password reset\n```'],
    good: [
      '```gherkin\nScenario: Reset password\n  Given a registered user on the sign-in page\n  When the user requests a password reset\n  Then a reset email is sent to the registered address within 1 minute\n```',
    ],
    fix: 'Order steps Given → When → Then. Split scenarios with several When/Then pairs into separate scenarios.',
    references: ['Cucumber Gherkin reference', 'Dan North, Introducing BDD (2006)'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const o = context.options;
  for (const sc of context.document.scenarios) {
    const where = { line: sc.line, column: sc.column };
    if (!sc.steps.length) {
      if (!sc.background && !/outline|template/i.test(sc.keyword)) {
        context.report({ ...where, message: `${sc.keyword} "${sc.name}" has no steps`, hint: 'Add Given/When/Then steps or remove the scenario.' });
      }
      continue;
    }
    /** @type {'Given'|'When'|'Then'|null} */
    let phase = null;
    let whenCount = 0;
    let hasThen = false;
    let reported = false;
    for (const step of sc.steps) {
      /** @type {'Given'|'When'|'Then'|null} */
      let kw = step.keyword === 'And' || step.keyword === 'But' ? phase : /** @type {any} */ (step.keyword);
      if (!kw) {
        context.report({ unit: step.unit, index: 0, length: step.keyword.length, message: `Scenario starts with "${step.keyword}"`, hint: 'Start with Given (context) or When (action).' });
        reported = true;
        kw = 'Given';
      }
      if (sc.background && kw !== 'Given') {
        context.report({ unit: step.unit, index: 0, length: step.keyword.length, message: `Background may only contain Given steps, found "${step.keyword}"`, hint: 'Move actions and outcomes into each scenario.' });
        reported = true;
      }
      if (phase && ORDER[kw] < ORDER[phase] && !reported) {
        const multiple = kw === 'When' && phase === 'Then';
        if (!multiple || !o.allowMultipleWhen) {
          context.report({
            unit: step.unit,
            index: 0,
            length: step.keyword.length,
            message: multiple ? '"When" after "Then": scenario tests more than one action' : `"${step.keyword}" appears after "${phase}"`,
            hint: multiple ? 'Split into one scenario per When/Then pair.' : 'Order the steps Given → When → Then.',
          });
          reported = true;
        }
      }
      if (kw === 'When' && step.keyword === 'When') whenCount++;
      if (kw === 'Then') hasThen = true;
      phase = kw;
    }
    if (sc.background) continue;
    if (!hasThen) {
      context.report({ ...where, message: `${sc.keyword} "${sc.name}" has no Then step (no verifiable outcome)`, hint: 'Add "Then <observable outcome>".' });
    }
    if (o.requireWhen !== false && whenCount === 0) {
      context.report({ ...where, message: `${sc.keyword} "${sc.name}" has no When step (no action under test)`, hint: 'Add "When <the action>" between Given and Then.' });
    }
  }
}
