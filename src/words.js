// Built-in word lists with deterministic replacement hints.
// Each list maps a term to the hint shown with --fix-suggestions.
// Extend per project via .reqlintrc.json: { "words": { "vague": ["snappy"] }, "allowWords": ["normal"] }

/** @type {Record<string, string>} */
export const VAGUE = {
  adequate: 'state the minimum acceptable value (e.g. "at least 4 GB free disk")',
  appropriate: 'name the exact condition or value that is appropriate',
  reasonable: 'replace with a number and unit (e.g. "within 2 business days")',
  sufficient: 'state the threshold that counts as sufficient',
  flexible: 'list the specific variations that must be supported',
  robust: 'name the failure it must survive (e.g. "continues serving reads when one node fails")',
  scalable: 'state load and growth targets (e.g. "supports 10,000 concurrent sessions")',
  reliable: 'state availability or error budget (e.g. "99.9% monthly availability")',
  secure: 'name the control (e.g. "encrypts data at rest with AES-256")',
  securely: 'name the control (e.g. "over TLS 1.2 or later")',
  significant: 'replace with a number or percentage',
  minimal: 'state the maximum allowed value',
  optimal: 'state the target value',
  acceptable: 'state the acceptance threshold',
  suitable: 'name the criteria that make it suitable',
  proper: 'describe the correct behaviour explicitly',
  properly: 'describe the correct behaviour explicitly',
  good: 'replace with a measurable quality criterion',
  large: 'replace with a size and unit (e.g. "files up to 2 GB")',
  small: 'replace with a size and unit',
  comprehensive: 'list exactly what must be covered',
  various: 'list the items explicitly',
  several: 'state the exact number',
  some: 'state which ones or how many',
  many: 'state the exact number',
  few: 'state the exact number',
  normal: 'define "normal" (e.g. "with up to 500 concurrent users")',
  stable: 'state the stability criterion (e.g. "no crash in a 72-hour soak test")',
  modern: 'name the supported versions (e.g. "the latest two versions of Chrome, Firefox and Safari")',
  effective: 'state how effectiveness is measured',
  sophisticated: 'describe the required capability concretely',
  'high quality': 'state the measurable quality criterion',
};

/** @type {Record<string, string>} */
export const WEASEL = {
  generally: 'remove it or state the exact exception',
  usually: 'remove it or state when the behaviour does not apply',
  normally: 'remove it or state the exception explicitly',
  typically: 'remove it or state the exception explicitly',
  mostly: 'replace with a percentage or remove',
  often: 'replace with a frequency (e.g. "every 15 minutes")',
  sometimes: 'state the exact condition',
  frequently: 'replace with a frequency',
  occasionally: 'replace with a frequency',
  largely: 'replace with a percentage or remove',
  mainly: 'state exactly what is covered',
  virtually: 'remove it',
  practically: 'remove it',
  essentially: 'remove it',
  basically: 'remove it',
  ideally: 'remove it; a requirement is either required or not',
  hopefully: 'remove it',
  relatively: 'state the baseline it is relative to',
  fairly: 'remove it or quantify',
  quite: 'remove it or quantify',
  rather: 'remove it or quantify',
  somewhat: 'remove it or quantify',
  roughly: 'state an explicit tolerance (e.g. "100 ±5")',
  'in most cases': 'state the cases explicitly',
  'in general': 'remove it or state the exceptions',
  'more or less': 'state an explicit tolerance',
};

/** @type {Record<string, string>} */
export const SUBJECTIVE = {
  'user-friendly': 'replace with an observable criterion (e.g. "90% of first-time users complete sign-up without help")',
  intuitive: 'replace with a usability target (e.g. "completed in under 3 clicks by 9 of 10 test users")',
  intuitively: 'replace with a usability target',
  easy: 'replace with a measurable task outcome (e.g. "in under 2 minutes without training")',
  easily: 'replace with a measurable task outcome',
  'easy to use': 'replace with a usability target (e.g. "SUS score of 80 or higher")',
  simple: 'state the measurable constraint (e.g. "no more than 5 form fields")',
  straightforward: 'state the measurable constraint',
  clean: 'reference a design specification or style guide',
  nice: 'reference a design specification or style guide',
  beautiful: 'reference a design specification or style guide',
  attractive: 'reference a design specification or style guide',
  pleasant: 'reference a design specification or style guide',
  elegant: 'reference a design specification or style guide',
  sleek: 'reference a design specification or style guide',
  polished: 'reference a design specification or style guide',
  delightful: 'replace with a measurable satisfaction target (e.g. "CSAT of 4.5/5")',
  enjoyable: 'replace with a measurable satisfaction target',
  convenient: 'state the concrete convenience (e.g. "one-click reorder")',
  seamless: 'state the concrete behaviour (e.g. "without re-entering credentials")',
  seamlessly: 'state the concrete behaviour (e.g. "without re-entering credentials")',
  smooth: 'state the measurable target (e.g. "renders at 60 fps")',
  'best-in-class': 'name the benchmark and the target value',
  'world-class': 'name the benchmark and the target value',
  'state-of-the-art': 'name the specific technique or benchmark',
  'cutting-edge': 'name the specific technique or benchmark',
  professional: 'reference a design specification or style guide',
};

/** @type {Record<string, string>} */
export const PERFORMANCE = {
  fast: 'state a bound (e.g. "within 200 ms at the 95th percentile")',
  quick: 'state a bound (e.g. "within 2 seconds")',
  quickly: 'state a bound (e.g. "within 2 seconds")',
  rapid: 'state a bound (e.g. "within 2 seconds")',
  rapidly: 'state a bound (e.g. "within 2 seconds")',
  instant: 'state a bound (e.g. "within 100 ms")',
  instantly: 'state a bound (e.g. "within 100 ms")',
  immediate: 'state a bound (e.g. "within 1 second")',
  immediately: 'state a bound (e.g. "within 1 second")',
  'real-time': 'state the latency bound (e.g. "within 500 ms of the event")',
  'near real-time': 'state the latency bound (e.g. "within 5 seconds of the event")',
  responsive: 'state the response-time bound (e.g. "responds to input within 100 ms")',
  snappy: 'state the response-time bound',
  speedy: 'state the response-time bound',
  promptly: 'state a bound (e.g. "within 1 business day")',
  timely: 'state a bound (e.g. "within 1 business day")',
  'in a timely manner': 'state a bound (e.g. "within 1 business day")',
  'without delay': 'state a bound (e.g. "within 1 second")',
  'low latency': 'state the latency bound (e.g. "p99 latency under 50 ms")',
  'high performance': 'state throughput and latency targets',
  performant: 'state throughput and latency targets',
  efficient: 'state the resource budget (e.g. "uses no more than 256 MB of memory")',
  efficiently: 'state the resource budget',
  'high throughput': 'state the throughput target (e.g. "1,000 requests per second")',
  'highly available': 'state the availability target (e.g. "99.95% monthly")',
  'high availability': 'state the availability target (e.g. "99.95% monthly")',
};

/** @type {Record<string, string>} */
export const ESCAPE = {
  'if possible': 'delete it; state the requirement unconditionally or give the exact condition',
  'where possible': 'delete it; state the requirement unconditionally or give the exact condition',
  'when possible': 'delete it; state the requirement unconditionally or give the exact condition',
  'wherever possible': 'delete it; state the requirement unconditionally or give the exact condition',
  'as far as possible': 'delete it; state the requirement unconditionally or give the exact condition',
  'to the extent possible': 'delete it; state the requirement unconditionally or give the exact condition',
  'as much as possible': 'replace with a measurable target',
  'if feasible': 'delete it; feasibility belongs in analysis, not in the requirement',
  'where feasible': 'delete it; feasibility belongs in analysis, not in the requirement',
  'if practical': 'delete it or state the exact condition',
  'where practical': 'delete it or state the exact condition',
  'when practical': 'delete it or state the exact condition',
  'as appropriate': 'delete it and state the exact condition',
  'where appropriate': 'delete it and state the exact condition',
  'if appropriate': 'delete it and state the exact condition',
  'as necessary': 'delete it and state the triggering condition',
  'if necessary': 'delete it and state the triggering condition',
  'where necessary': 'delete it and state the triggering condition',
  'when necessary': 'delete it and state the triggering condition',
  'as needed': 'delete it and state the triggering condition',
  'if needed': 'delete it and state the triggering condition',
  'when needed': 'delete it and state the triggering condition',
  'as required': 'delete it and state who requires it and when',
  'as applicable': 'delete it and list where it applies',
  'where applicable': 'delete it and list where it applies',
  'if applicable': 'delete it and list where it applies',
  'if time permits': 'delete it; schedule is not a requirement condition',
  'if budget allows': 'delete it; budget is not a requirement condition',
  'best effort': 'state the minimum guaranteed outcome',
  'best efforts': 'state the minimum guaranteed outcome',
  'endeavour to': 'replace with "shall"',
  'endeavor to': 'replace with "shall"',
  'try to': 'replace with "shall" plus the exact behaviour',
  'attempt to': 'state the outcome, and what happens on failure',
  'aim to': 'replace with "shall" plus a measurable target',
  'strive to': 'replace with "shall" plus a measurable target',
};

/** @type {Record<string, string>} */
export const QUANTIFIERS = {
  all: 'bound the set (e.g. "all invoices in the current billing period")',
  always: 'state the conditions and the verification window',
  never: 'state the positive behaviour and the conditions',
  every: 'bound the set',
  everyone: 'name the roles',
  everything: 'list the items',
  everybody: 'name the roles',
  none: 'state the positive constraint',
  nobody: 'name the roles that are excluded',
  nothing: 'state the positive constraint',
  any: 'bound the set or name the allowed values',
  anyone: 'name the roles',
  anything: 'list the allowed items',
  'at all times': 'state the availability target (e.g. "99.9% monthly")',
  'under all circumstances': 'list the circumstances',
  'without exception': 'list the scope explicitly',
  '100%': 'state a realistic, verifiable target and measurement window',
};

/** @type {Record<string, string>} */
export const OPEN_ENDED = {
  etc: 'list every item explicitly',
  'et cetera': 'list every item explicitly',
  'and so on': 'list every item explicitly',
  'and so forth': 'list every item explicitly',
  'and the like': 'list every item explicitly',
  'among others': 'list every item explicitly',
  'and others': 'list every item explicitly',
  'and more': 'list every item explicitly',
  'or similar': 'name the accepted alternatives',
  'including but not limited to': 'make the list exhaustive',
  'but not limited to': 'make the list exhaustive',
  'such as': 'make the list exhaustive ("one of: A, B, C")',
  'for example': 'move examples to a note; state the exhaustive rule',
  'e.g.': 'move examples to a note; state the exhaustive rule',
};

/** @type {Record<string, Record<string, string>>} */
export const WORD_LISTS = {
  vague: VAGUE,
  weasel: WEASEL,
  subjective: SUBJECTIVE,
  performance: PERFORMANCE,
  escape: ESCAPE,
  quantifiers: QUANTIFIERS,
  openEnded: OPEN_ENDED,
};

/**
 * Merge built-in lists with project additions and the allow list.
 * @param {Record<string, string[]>} [extra]
 * @param {string[]} [allow]
 * @returns {Record<string, Record<string, string>>}
 */
export function buildWordLists(extra = {}, allow = []) {
  const allowSet = new Set(allow.map((w) => w.toLowerCase()));
  /** @type {Record<string, Record<string, string>>} */
  const out = {};
  for (const [name, list] of Object.entries(WORD_LISTS)) {
    /** @type {Record<string, string>} */
    const merged = {};
    for (const [term, hint] of Object.entries(list)) if (!allowSet.has(term)) merged[term] = hint;
    for (const term of extra[name] || []) {
      const t = String(term).toLowerCase();
      if (!allowSet.has(t) && !merged[t]) merged[t] = 'replace with a measurable, verifiable criterion';
    }
    out[name] = merged;
  }
  return out;
}
