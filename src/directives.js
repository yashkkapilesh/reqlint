// Inline configuration comments:
//   <!-- reqlint-disable REQ001, weasel-words -->   ...   <!-- reqlint-enable -->
//   <!-- reqlint-disable-next-line REQ014 -->
//   <!-- reqlint-disable-line -->
// In .feature/.txt/.csv files the same directives work after "#" or "//".

const DIRECTIVE_RE = /(?:<!--|#|\/\/)\s*reqlint-(disable-next-line|disable-line|disable|enable)\b(.*?)(?:-->|$)/;

/**
 * @typedef {{ start: number, end: number, rules: Set<string> | null }} Range
 * @typedef {{ isDisabled: (ruleId: string, ruleName: string, line: number) => boolean }} Directives
 */

/**
 * @param {string} spec
 * @returns {Set<string> | null} null means "all rules"
 */
function parseRuleList(spec) {
  const body = spec.split(/\s--\s/)[0];
  const names = body
    .split(/[\s,]+/)
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  return names.length ? new Set(names) : null;
}

/**
 * Collect directives from raw source lines.
 * @param {string[]} lines
 * @returns {Directives}
 */
export function collectDirectives(lines) {
  /** @type {Range[]} */
  const ranges = [];
  /** @type {Range[]} */
  const open = [];
  lines.forEach((text, i) => {
    const line = i + 1;
    const m = text.match(DIRECTIVE_RE);
    if (!m) return;
    const rules = parseRuleList(m[2] || '');
    switch (m[1]) {
      case 'disable-next-line':
        ranges.push({ start: line + 1, end: line + 1, rules });
        break;
      case 'disable-line':
        ranges.push({ start: line, end: line, rules });
        break;
      case 'disable': {
        const r = { start: line, end: Number.POSITIVE_INFINITY, rules };
        ranges.push(r);
        open.push(r);
        break;
      }
      case 'enable': {
        for (const r of open) {
          if (r.end !== Number.POSITIVE_INFINITY) continue;
          if (rules === null || r.rules === null || [...r.rules].every((x) => rules.has(x))) r.end = line;
        }
        break;
      }
      default:
        break;
    }
  });
  return {
    isDisabled(ruleId, ruleName, line) {
      const id = ruleId.toLowerCase();
      const name = ruleName.toLowerCase();
      return ranges.some(
        (r) => line >= r.start && line <= r.end && (r.rules === null || r.rules.has(id) || r.rules.has(name)),
      );
    },
  };
}
