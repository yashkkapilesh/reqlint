import { lowerFirst, stripEndPunct, upperFirst } from '../src/rule-utils.js';

const SUBJ = "(?:(?:the|a|an|each|every)\\s+)?[A-Za-z0-9][\\w'’/-]*(?:\\s+(?!(?:when|if|while|where|then)\\b)[A-Za-z0-9][\\w'’/()-]*){0,5}";

/**
 * @param {string} modals regex alternation
 */
function patterns(modals) {
  const M = `(?:${modals})`;
  return {
    ubiquitous: new RegExp(`^${SUBJ}\\s+${M}\\s+\\S`, 'i'),
    event: new RegExp(`^(?:when|whenever)\\s+[^,]+,\\s*${SUBJ}\\s+${M}\\s+\\S`, 'i'),
    state: new RegExp(`^(?:while|during)\\s+[^,]+,\\s*(?:when\\s+[^,]+,\\s*)?${SUBJ}\\s+${M}\\s+\\S`, 'i'),
    unwanted: new RegExp(`^if\\s+[^,]+,\\s*then\\s+${SUBJ}\\s+${M}\\s+\\S`, 'i'),
    optional: new RegExp(`^where\\s+[^,]+,\\s*(?:(?:when|while)\\s+[^,]+,\\s*)?${SUBJ}\\s+${M}\\s+\\S`, 'i'),
    ifNoThen: new RegExp(`^if\\s+([^,]+),\\s*(?!then\\b)(${SUBJ}\\s+${M}\\s+.*)$`, 'i'),
  };
}

/** @type {import('../src/registry.js').RuleMeta} */
export const meta = {
  id: 'REQ021',
  name: 'ears-conformance',
  category: 'structure',
  description: 'Checks "shall" statements match an EARS pattern: ubiquitous, event (When), state (While), unwanted (If … then) or optional (Where).',
  severity: 'warn',
  appliesTo: ['requirement'],
  options: { modals: ['shall'] },
  strictOptions: { modals: ['shall', 'must'] },
  docs: {
    rationale:
      'EARS (Easy Approach to Requirements Syntax, Mavin et al., Rolls-Royce) gives five templates that put the trigger or state first and the system response last. Requirements in these forms are shorter and easier to test, and they leave out fewer conditions.',
    bad: ['- The system shall lock the account if the user enters a wrong password 5 times.'],
    good: [
      '- If the user enters a wrong password 5 consecutive times, then the system shall lock the account for 15 minutes.',
      '- When the user selects Export, the system shall download the report as a CSV file.',
      '- While the device is offline, the app shall queue outgoing messages.',
    ],
    fix: 'Rewrite with a template: "The <system> shall <response>", "When <trigger>, the <system> shall …", "While <state>, …", "If <condition>, then …", "Where <feature>, …". When the trigger comes after the response, the hint gives a reordered draft.',
    references: ['Mavin et al., Easy Approach to Requirements Syntax (EARS), RE 2009', 'INCOSE Guide to Writing Requirements, R1 Structured statements'],
  },
};

/** @param {import('../src/engine.js').RuleContext} context */
export function check(context) {
  const modals = /** @type {string[]} */ (context.options.modals || ['shall']);
  const alt = modals.map((m) => m.replace(/\s+/g, '\\s+')).join('|');
  const P = patterns(alt);
  const modalRe = new RegExp(`\\b(${alt})\\b`, 'i');
  for (const unit of context.units()) {
    const body = unit.text.slice(unit.bodyOffset);
    if (!modalRe.test(body)) continue;
    const lead = body.length - body.trimStart().length;
    const s = stripEndPunct(body.replace(/\s+/g, ' ').trim());
    const at = unit.bodyOffset + lead;
    const len = body.trim().length;

    const ifNoThen = s.match(P.ifNoThen);
    if (ifNoThen) {
      context.report({
        unit,
        index: at,
        length: len,
        message: 'Unwanted-behaviour requirement is missing "then" (EARS: "If <condition>, then the <system> shall …")',
        hint: `Draft: "If ${ifNoThen[1].trim()}, then ${lowerFirst(ifNoThen[2])}."`,
        fix: { index: at, length: len, text: `If ${ifNoThen[1].trim()}, then ${lowerFirst(ifNoThen[2])}.` },
      });
      continue;
    }
    if (/\bshall\s+be\s+(?:able|capable)\s+(?:to|of)\b/i.test(s)) {
      context.report({
        unit,
        index: at,
        length: len,
        message: '"shall be able to" states a capability, not a system response',
        hint: 'Name the behaviour: "When <trigger>, the <system> shall <verb> …".',
      });
      continue;
    }
    if (P.ubiquitous.test(s)) {
      // A trigger placed after the response: reorder into an event/state/unwanted pattern.
      const modalMatch = s.match(modalRe);
      const afterModal = modalMatch ? s.slice((modalMatch.index ?? 0) + modalMatch[0].length) : '';
      const trailing = afterModal.match(/^(.*\S)\s*,?\s+\b(when|whenever|if|while)\s+(.{3,})$/i);
      const escapeCond = trailing && /^(possible|necessary|needed|appropriate|applicable|feasible|practical|required|practicable)\b/i.test(trailing[3]);
      if (trailing && modalMatch && !escapeCond) {
        const subject = s.slice(0, modalMatch.index).trim();
        const modal = modalMatch[0].toLowerCase();
        const kw = trailing[2].toLowerCase();
        const cond = trailing[3].trim();
        const response = `${lowerFirst(subject)} ${modal} ${trailing[1].trim()}`;
        const draft =
          kw === 'if' ? `If ${cond}, then ${response}.` : `${upperFirst(kw === 'whenever' ? 'when' : kw)} ${cond}, ${response}.`;
        context.report({
          unit,
          index: at,
          length: len,
          message: `Trigger "${trailing[2]} …" comes after the response; EARS puts the condition first`,
          hint: `Draft: "${draft}"`,
          fix: { index: at, length: len, text: draft },
        });
      }
      continue;
    }
    if (P.event.test(s) || P.state.test(s) || P.unwanted.test(s) || P.optional.test(s)) continue;
    const pre = s.match(/^(when|whenever|while|if|where|once|after|on|upon|during)\b/i);
    const hint = pre
      ? /^(once|after|on|upon)$/i.test(pre[1])
        ? `Start event-driven requirements with "When": "When <trigger>, the <system> shall <response>."`
        : 'Separate the precondition with a comma and name the system: "<Keyword> <condition>, the <system> shall <response>."'
      : 'Use an EARS template: "The <system> shall <response>" or "When <trigger>, the <system> shall <response>".';
    context.report({
      unit,
      index: at,
      length: len,
      message: 'Requirement does not match an EARS pattern (ubiquitous, event, state, unwanted, optional)',
      hint,
    });
  }
}
