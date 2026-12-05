// Helpers for rule authors. Import from "reqlint/src/rule-utils.js" in custom rules.

/** Base-form action verbs commonly found in requirements (used by compound-requirement). */
export const ACTION_VERBS = new Set(
  `accept add allow alert approve archive assign authenticate authorise authorize block calculate cancel capture change charge
check close compute confirm convert copy create debit decline decrypt delete deny deploy disable display download edit email
enable encrypt enforce escalate estimate export fetch filter flag forward generate grant hide import indicate inform initiate
insert invite issue load lock log mark merge migrate monitor move notify open pay persist post prevent print process prompt
provide publish purge queue record redirect refresh refund register reject release reload remove render renew replace reply
report request reserve reset restore retain retry return revoke route save scan schedule search select send set share show
sign sort start stop store submit suspend sync synchronise synchronize terminate track transfer transmit trigger unlock
update upload validate verify view warn write`
    .split(/\s+/)
    .filter(Boolean),
);

/** Irregular past participles mapped to base form. */
export const IRREGULAR_PARTICIPLES = {
  sent: 'send',
  shown: 'show',
  given: 'give',
  taken: 'take',
  written: 'write',
  overwritten: 'overwrite',
  kept: 'keep',
  held: 'hold',
  built: 'build',
  rebuilt: 'rebuild',
  made: 'make',
  done: 'do',
  seen: 'see',
  chosen: 'choose',
  hidden: 'hide',
  known: 'know',
  found: 'find',
  paid: 'pay',
  sold: 'sell',
  told: 'tell',
  brought: 'bring',
  bought: 'buy',
  caught: 'catch',
  thrown: 'throw',
  drawn: 'draw',
  driven: 'drive',
  frozen: 'freeze',
  withdrawn: 'withdraw',
  spent: 'spend',
  forgotten: 'forget',
  begun: 'begin',
  read: 'read',
  reset: 'reset',
  set: 'set',
  put: 'put',
  shut: 'shut',
  split: 'split',
};

const DROP_D = [
  'ated', 'ized', 'ised', 'used', 'ored', 'ured', 'ived', 'aved', 'osed', 'ased', 'uced', 'nced', 'rged', 'ired', 'eted', 'ared',
  'uled', 'bled', 'dled', 'tled', 'pled', 'gled', 'kled', 'oded', 'uded', 'ided', 'ved', 'ced', 'ged', 'zed',
];

/**
 * Best-effort base form of a past participle ("validated" -> "validate").
 * @param {string} word
 */
export function participleBase(word) {
  const w = word.toLowerCase();
  if (Object.hasOwn(IRREGULAR_PARTICIPLES, w)) return IRREGULAR_PARTICIPLES[/** @type {keyof typeof IRREGULAR_PARTICIPLES} */ (w)];
  if (w.endsWith('ied')) return `${w.slice(0, -3)}y`;
  if (w.endsWith('ssed') || w.endsWith('eed')) return w.slice(0, -2);
  if (w.endsWith('ed')) {
    const stem = w.slice(0, -2);
    if (/([bdfgkmnprtz])\1$/.test(stem)) return stem.slice(0, -1);
    if (DROP_D.some((e) => w.endsWith(e))) return w.slice(0, -1);
    return stem;
  }
  return w;
}

/** Past participles that behave like adjectives and do not imply a hidden actor. */
export const ADJECTIVAL_PARTICIPLES = new Set([
  'able', 'based', 'located', 'compliant', 'limited', 'expected', 'supposed', 'used', 'aligned', 'interested', 'concerned', 'related',
  'connected', 'authenticated', 'authorized', 'authorised', 'enabled', 'disabled', 'allowed', 'permitted',
  'prohibited', 'forbidden', 'restricted', 'designed', 'intended', 'committed', 'subjected', 'exposed',
]);

/**
 * All regex matches with index.
 * @param {string} text
 * @param {RegExp} re must be global
 */
export function matchAll(text, re) {
  return [...text.matchAll(re)].map((m) => ({ index: m.index ?? 0, match: m[0], groups: m }));
}

/** @param {string} s */
export function lowerFirst(s) {
  return /^[A-Z][a-z]/.test(s) ? s[0].toLowerCase() + s.slice(1) : s;
}

/** @param {string} s */
export function upperFirst(s) {
  return s ? s[0].toUpperCase() + s.slice(1) : s;
}

/** @param {string} s */
export function stripEndPunct(s) {
  return s.replace(/[\s.;,:]+$/, '');
}

/**
 * Compute a deletion span for a phrase, swallowing an adjacent comma/space so the
 * remaining sentence reads cleanly.
 * @param {string} text
 * @param {number} index
 * @param {number} length
 * @returns {{ index: number, length: number }}
 */
export function deletionSpan(text, index, length) {
  let start = index;
  let end = index + length;
  const before = text.slice(0, start);
  const after = text.slice(end);
  const commaBefore = before.match(/,\s*$/);
  if (commaBefore) {
    start -= commaBefore[0].length;
  } else if (/^\s*,\s*/.test(after)) {
    end += (after.match(/^\s*,\s*/) || [''])[0].length;
    return { index: start, length: end - start };
  } else if (/\s$/.test(before)) {
    start -= 1;
  } else if (/^\s/.test(after)) {
    end += 1;
  }
  return { index: start, length: end - start };
}
