// Document builder shared by all parsers. It turns source text runs into the
// lintable model: units (requirements, stories, criteria, steps, titles),
// stories, scenarios, headings, ID definitions and references.

import { ANY_MODAL_RE, STRONG_MODAL_RE, blank, locate, makeRun, sliceRun, splitSentences, trimRun } from '../text.js';

/**
 * @typedef {import('../text.js').TextRun} TextRun
 * @typedef {import('../text.js').Segment} Segment
 * @typedef {'requirement'|'story'|'criterion'|'step'|'title'} UnitKind
 * @typedef {{
 *   kind: UnitKind,
 *   run: TextRun,
 *   text: string,
 *   clean: string,
 *   id?: string,
 *   bodyOffset: number,
 *   list: boolean,
 *   section: string,
 *   storyIndex?: number,
 *   line: number,
 *   column: number,
 * }} Unit
 * @typedef {{ keyword: string, text: string, line: number, column: number, unit: Unit }} Step
 * @typedef {{ name: string, keyword: string, line: number, column: number, steps: Step[], background: boolean, storyIndex?: number }} Scenario
 * @typedef {{ index: number, line: number, column: number, title: string, id?: string, level: number, statement: Unit | null, criteria: Unit[], scenarios: Scenario[] }} Story
 * @typedef {{ level: number, text: string, line: number, number?: string, slug: string }} Heading
 * @typedef {{ id: string, line: number, column: number }} Definition
 * @typedef {{ kind: 'id'|'section'|'anchor', target: string, line: number, column: number, length: number }} Reference
 * @typedef {{ line: number, text: string }} ProseLine
 * @typedef {{
 *   path: string,
 *   format: 'markdown'|'text'|'feature'|'csv',
 *   source: string,
 *   lines: string[],
 *   prose: ProseLine[],
 *   units: Unit[],
 *   stories: Story[],
 *   scenarios: Scenario[],
 *   headings: Heading[],
 *   definitions: Definition[],
 *   references: Reference[],
 *   strongModalCount: number,
 *   fatal?: string,
 * }} LintDocument
 * @typedef {{
 *   idPattern: string,
 *   sectionPattern: string,
 *   csv?: Record<string, string[]>,
 * }} ParseOptions
 */

const NOT_IDS = 'AES|SHA|UTF|TLS|SSL|ISO|IEC|IEEE|RFC|HTTP|HTTPS|MD|ECMA|COVID|WCAG|PCI|SOC|CVE|IPV|ES|UTC|GMT|ASCII|ANSI|EN|DIN|BS|ISBN|SKU|MP|H|X|PDF|WPA|ARM|EC|P|T|USB|HDMI|LTE|G';
export const DEFAULT_ID_PATTERN =
  `\\b(?:(?:REQ|FR|NFR|BR|SR|UR|SYS|SW|HLR|LLR|US|STORY|UC|AC|RULE)[-_.]?\\d+(?:\\.\\d+)*|(?!(?:${NOT_IDS})-)[A-Z][A-Z0-9]{1,9}-\\d+(?:\\.\\d+)*)\\b`;
export const DEFAULT_SECTION_PATTERN =
  '\\b(requirements?|acceptance|criteria|constraints?|specifications?|nfrs?|business rules?|functional|non-functional|quality attributes?)\\b';

const STORY_RE = /^[\s*_]*as\s+an?\s+[A-Za-z]/i;
const SECTION_REF_RE = /\b(?:section|sec\.|§)\s*(\d+(?:\.\d+)*)/gi;

export class DocumentBuilder {
  /**
   * @param {string} path
   * @param {LintDocument['format']} format
   * @param {string} source
   * @param {ParseOptions} options
   */
  constructor(path, format, source, options) {
    this.options = options;
    this.idRe = new RegExp(options.idPattern || DEFAULT_ID_PATTERN, 'g');
    this.leadingIdRe = new RegExp(
      `^[\\s\\[(*_\`]*(${options.idPattern || DEFAULT_ID_PATTERN})[\\])*_\`]*\\s*(?:[:.\\-–—|)]\\s*)?`,
    );
    this.sectionRe = new RegExp(options.sectionPattern || DEFAULT_SECTION_PATTERN, 'i');
    /** @type {LintDocument} */
    this.doc = {
      path,
      format,
      source,
      lines: source.split(/\r?\n/),
      prose: [],
      units: [],
      stories: [],
      scenarios: [],
      headings: [],
      definitions: [],
      references: [],
      strongModalCount: 0,
    };
    /** @type {Heading[]} */
    this.headingStack = [];
    /** @type {Story | null} */
    this.story = null;
    /** @type {{ level: number } | null} */
    this.ac = null;
    /** @type {Scenario | null} */
    this.scenario = null;
    /** Row-level context id (CSV issue key). @type {string | undefined} */
    this.contextId = undefined;
    /** @type {Map<string, number>} */
    this.slugCounts = new Map();
    /** Treat all prose as requirement content (CSV tickets). */
    this.forceSection = false;
  }

  get section() {
    return this.headingStack.map((h) => h.text).join(' > ');
  }

  get inRequirementSection() {
    if (this.forceSection) return true;
    return this.headingStack.some((h) => (h.level > 1 || h.text.split(/\s+/).length <= 3) && this.sectionRe.test(h.text));
  }

  get headingLevel() {
    return this.headingStack.length ? this.headingStack[this.headingStack.length - 1].level : 0;
  }

  /**
   * Leading requirement ID of a text, if any.
   * @param {string} text
   * @returns {{ id: string, end: number } | null}
   */
  leadingId(text) {
    const m = this.leadingIdRe.exec(text);
    return m ? { id: m[1], end: m[0].length } : null;
  }

  /**
   * @param {Definition} def
   */
  define(def) {
    this.doc.definitions.push(def);
  }

  /**
   * Create a unit from a run and register references.
   * @param {UnitKind} kind
   * @param {TextRun} rawRun
   * @param {{ list?: boolean, allowDefine?: boolean }} [opts]
   * @returns {Unit | null}
   */
  addUnit(kind, rawRun, opts = {}) {
    const run = trimRun(rawRun);
    if (!run.text || !/[A-Za-z]/.test(run.text)) return null;
    const lead = this.leadingId(run.text);
    const pos = locate(run, 0);
    /** @type {Unit} */
    const unit = {
      kind,
      run,
      text: run.text,
      clean: blank(run.text, new RegExp(this.idRe.source, 'g')),
      id: lead ? lead.id : this.contextId,
      bodyOffset: lead ? lead.end : 0,
      list: !!opts.list,
      section: this.section,
      storyIndex: this.story ? this.story.index : undefined,
      line: pos.line,
      column: pos.column,
    };
    if (lead && opts.allowDefine !== false) {
      const p = locate(run, run.text.indexOf(lead.id));
      this.define({ id: lead.id, line: p.line, column: p.column });
    }
    // ID references (excluding the unit's own leading ID).
    for (const m of run.text.matchAll(new RegExp(this.idRe.source, 'g'))) {
      const idx = m.index ?? 0;
      if (lead && idx < lead.end) continue;
      const p = locate(run, idx);
      this.doc.references.push({ kind: 'id', target: m[0], line: p.line, column: p.column, length: m[0].length });
    }
    for (const m of run.text.matchAll(SECTION_REF_RE)) {
      const p = locate(run, m.index ?? 0);
      this.doc.references.push({ kind: 'section', target: m[1], line: p.line, column: p.column, length: m[0].length });
    }
    if (kind === 'requirement') this.doc.strongModalCount += (unit.clean.match(STRONG_MODAL_RE) || []).length;
    this.doc.units.push(unit);
    return unit;
  }

  /**
   * @param {number} level
   * @param {TextRun} run
   */
  heading(level, run) {
    const text = run.text.replace(/\s+/g, ' ').trim();
    const pos = locate(run, 0);
    while (this.headingStack.length && this.headingStack[this.headingStack.length - 1].level >= level) this.headingStack.pop();
    if (this.story && level <= this.story.level) this.endStory();
    if (this.ac && level <= this.ac.level) this.ac = null;
    this.scenario = null;
    const numMatch = text.match(/^(?:(?:section|chapter)\s+)?(\d+(?:\.\d+)*)\.?(?:\s|$)/i);
    let slug = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s_-]/gu, '')
      .replace(/\s/g, '-');
    const count = this.slugCounts.get(slug) || 0;
    this.slugCounts.set(slug, count + 1);
    if (count > 0) slug = `${slug}-${count}`;
    /** @type {Heading} */
    const heading = { level, text, line: pos.line, number: numMatch ? numMatch[1] : undefined, slug };
    this.doc.headings.push(heading);
    this.headingStack.push(heading);

    const lead = this.leadingId(text);
    const anyId = text.match(new RegExp(this.idRe.source));
    const headingId = lead ? lead.id : anyId ? anyId[0] : undefined;
    if (headingId) {
      const p = locate(run, run.text.indexOf(headingId));
      this.define({ id: headingId, line: p.line, column: p.column });
    }
    const isAc = /^(?:\d+(?:\.\d+)*\.?\s+)?(acceptance\s+(criteria|tests?)|ac)\b/i.test(text);
    const isStory =
      !isAc &&
      (/^(?:\d+(?:\.\d+)*\.?\s+)?(?:user\s+)?story\b(?!\s*map)/i.test(text) ||
        /^(?:US|STORY)[-_]?\d+/i.test(text) ||
        STORY_RE.test(text));
    if (isAc && this.story) {
      this.ac = { level };
    } else if (isStory) {
      this.startStory({ title: text, id: headingId, level, line: pos.line, column: pos.column });
      if (STORY_RE.test(text.slice(lead ? lead.end : 0))) {
        const unit = this.addUnit('story', run, { allowDefine: false });
        if (unit && this.story) this.story.statement = unit;
      }
    }
  }

  /**
   * @param {{ title: string, id?: string, level: number, line: number, column: number }} s
   */
  startStory(s) {
    this.endStory();
    this.story = {
      index: this.doc.stories.length,
      line: s.line,
      column: s.column,
      title: s.title,
      id: s.id ?? this.contextId,
      level: s.level,
      statement: null,
      criteria: [],
      scenarios: [],
    };
    this.doc.stories.push(this.story);
    this.ac = null;
    this.scenario = null;
  }

  endStory() {
    this.story = null;
    this.ac = null;
    this.scenario = null;
  }

  /** Enter acceptance-criteria mode from a label line ("Acceptance criteria:"). */
  acLabel() {
    this.ac = { level: Number.POSITIVE_INFINITY };
    this.scenario = null;
  }

  /**
   * Start a Gherkin scenario.
   * @param {string} keyword
   * @param {string} name
   * @param {number} line
   * @param {number} column
   * @param {boolean} [background]
   */
  startScenario(keyword, name, line, column, background = false) {
    /** @type {Scenario} */
    const sc = { name, keyword, line, column, steps: [], background, storyIndex: this.story ? this.story.index : undefined };
    this.scenario = sc;
    this.doc.scenarios.push(sc);
    if (this.story) this.story.scenarios.push(sc);
    return sc;
  }

  /**
   * Add a Gherkin step.
   * @param {string} keyword normalised keyword (Given/When/Then/And/But/*)
   * @param {TextRun} run full step run (including keyword)
   */
  step(keyword, run) {
    const hasMain = this.scenario && this.scenario.steps.some((s) => s.keyword === 'When' || s.keyword === 'Then');
    if (!this.scenario || (keyword === 'Given' && hasMain && !this.scenario.background)) {
      const p = locate(run, 0);
      this.startScenario('Scenario', '(inline)', p.line, p.column);
    }
    const unit = this.addUnit('step', run);
    if (!unit || !this.scenario) return;
    this.scenario.steps.push({ keyword, text: unit.text, line: unit.line, column: unit.column, unit });
  }

  /**
   * Classify and add a block of prose (a list item or a paragraph).
   * @param {Segment[]} segments
   * @param {{ list: boolean, forceAc?: boolean }} opts
   */
  block(segments, opts) {
    if (!segments.length) return;
    const run = trimRun(makeRun(segments));
    if (!run.text) return;
    const stepMatch = run.text.match(/^[*_\s]*(Given|When|Then|And|But)[*_]*\s+\S/);
    if (stepMatch && (this.story || this.scenario || opts.forceAc)) {
      this.step(stepMatch[1], run);
      return;
    }
    const scenarioMatch = run.text.match(/^[*_\s]*(Scenario(?: Outline)?|Example|Background)[*_]*\s*:[*_]*\s*(.*)$/i);
    if (scenarioMatch) {
      const p = locate(run, 0);
      this.startScenario(scenarioMatch[1], scenarioMatch[2], p.line, p.column, /background/i.test(scenarioMatch[1]));
      return;
    }
    const lead = this.leadingId(run.text);
    const body = run.text.slice(lead ? lead.end : 0);
    if (STORY_RE.test(body)) {
      if (!this.story || this.story.statement) {
        const p = locate(run, 0);
        this.startStory({
          title: body.slice(0, 80),
          id: lead ? lead.id : undefined,
          level: this.headingLevel || 0,
          line: p.line,
          column: p.column,
        });
      }
      const unit = this.addUnit('story', run, { list: opts.list });
      if (unit && this.story) {
        this.story.statement = unit;
        if (lead && !this.story.id) this.story.id = lead.id;
      }
      return;
    }
    if (this.ac || opts.forceAc) {
      this.scenario = null;
      const spans = opts.list || opts.forceAc ? [{ start: 0, end: run.text.length }] : splitSentences(run.text);
      for (const sp of spans) {
        const unit = this.addUnit('criterion', sliceRun(run, sp.start, sp.end), { list: opts.list });
        if (unit && this.story) this.story.criteria.push(unit);
      }
      return;
    }
    const inSection = this.inRequirementSection;
    if (opts.list) {
      if (lead || ANY_MODAL_RE.test(body) || inSection) this.addUnit('requirement', run, { list: true });
      return;
    }
    for (const sp of splitSentences(run.text)) {
      const sub = sliceRun(run, sp.start, sp.end);
      const subLead = this.leadingId(sub.text);
      const strong = /\b(shall|must|is required to|are required to)\b/i.test(sub.text);
      if (subLead || strong || (inSection && ANY_MODAL_RE.test(sub.text))) this.addUnit('requirement', sub);
    }
  }

  /**
   * Add a table row (cells already split, with source positions).
   * @param {Segment[]} cells
   */
  tableRow(cells) {
    const idCell = cells.find((c) => {
      const lead = this.leadingId(c.text);
      return !!lead && c.text.slice(lead.end).replace(/[*_`\s]/g, '') === '';
    });
    const idx = idCell ? cells.indexOf(idCell) : -1;
    const candidates = cells.filter((_, i) => i !== idx);
    const textCell = candidates.reduce(
      (best, c) => (c.text.split(/\s+/).length > (best ? best.text.split(/\s+/).length : 0) ? c : best),
      /** @type {Segment | null} */ (null),
    );
    if (idCell) {
      const id = (this.leadingId(idCell.text) || { id: '' }).id;
      const offset = idCell.text.indexOf(id);
      this.define({ id, line: idCell.line, column: idCell.column + offset });
    }
    if (!textCell || textCell.text.split(/\s+/).length < 3) return;
    const run = makeRun([textCell]);
    const isReq = idCell || ANY_MODAL_RE.test(textCell.text) || (this.inRequirementSection && /\b(shall|must|should)\b/i.test(textCell.text));
    if (!isReq) return;
    const prev = this.contextId;
    if (idCell) this.contextId = (this.leadingId(idCell.text) || { id: undefined }).id;
    if (this.ac) {
      const unit = this.addUnit('criterion', run);
      if (unit && this.story) this.story.criteria.push(unit);
    } else if (STORY_RE.test(textCell.text)) {
      this.startStory({ title: textCell.text.slice(0, 80), id: this.contextId, level: this.headingLevel, line: textCell.line, column: textCell.column });
      const unit = this.addUnit('story', run);
      if (unit && this.story) this.story.statement = unit;
    } else {
      this.addUnit('requirement', run);
    }
    this.contextId = prev;
  }

  /** @param {number} line @param {string} text */
  prose(line, text) {
    this.doc.prose.push({ line, text });
  }

  finish() {
    this.endStory();
    return this.doc;
  }
}
