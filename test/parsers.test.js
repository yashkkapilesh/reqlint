import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseDocument } from '../src/parsers/index.js';
import { parseCsvRows } from '../src/parsers/csv.js';
import { DEFAULT_ID_PATTERN, DEFAULT_SECTION_PATTERN } from '../src/parsers/builder.js';
import { splitSentences } from '../src/text.js';

const opts = { idPattern: DEFAULT_ID_PATTERN, sectionPattern: DEFAULT_SECTION_PATTERN };

test('markdown: requirement detection by modal, ID and section', () => {
  const md = [
    '# Spec',
    '',
    'Intro text that will describe things. The system shall log in users.',
    '',
    '## Requirements',
    '',
    '- Fast page loads',
    '- REQ-7: Export to CSV',
    '',
    '## Notes',
    '',
    '- A plain list item in notes',
    '',
    '```js',
    'const x = "The system shall not be linted";',
    '```',
  ].join('\n');
  const doc = parseDocument('a.md', md, opts);
  const reqs = doc.units.filter((u) => u.kind === 'requirement').map((u) => u.text);
  assert.deepEqual(reqs, ['The system shall log in users.', 'Fast page loads', 'REQ-7: Export to CSV']);
  assert.deepEqual(doc.definitions.map((d) => d.id), ['REQ-7']);
});

test('markdown: stories, acceptance criteria labels and gherkin fences', () => {
  const md = [
    '### Story US-12: Reset password',
    '',
    'As a member, I want to reset my password, so that I can sign in again.',
    '',
    '**Acceptance criteria:**',
    '- A reset link is emailed within 1 minute',
    '- The link expires after 24 hours',
    '',
    '```gherkin',
    'Scenario: Expired link',
    '  Given a reset link older than 24 hours',
    '  When the member opens it',
    '  Then an "expired" message is shown',
    '```',
  ].join('\n');
  const doc = parseDocument('a.md', md, opts);
  assert.equal(doc.stories.length, 1);
  const s = doc.stories[0];
  assert.equal(s.id, 'US-12');
  assert.match(s.statement?.text || '', /^As a member/);
  assert.equal(s.criteria.length, 2);
  assert.equal(s.scenarios.length, 1);
  assert.deepEqual(s.scenarios[0].steps.map((x) => x.keyword), ['Given', 'When', 'Then']);
  assert.equal(s.scenarios[0].steps[1].line, 12);
});

test('markdown: front matter, HTML comments and tables', () => {
  const md = ['---', 'title: The system shall be ignored', '---', '<!-- The system shall be ignored too -->', '| ID | Requirement |', '| --- | --- |', '| FR-1 | The system shall export reports nightly. |'].join('\n');
  const doc = parseDocument('a.md', md, opts);
  assert.equal(doc.units.length, 1);
  assert.equal(doc.units[0].id, 'FR-1');
  assert.equal(doc.units[0].line, 7);
  assert.equal(doc.units[0].column, 10);
});

test('markdown: references to sections, IDs and anchors are collected', () => {
  const md = '## 1 Intro\n\nSee [x](#missing).\n\n- REQ-1: The system shall follow section 2 and REQ-9.';
  const doc = parseDocument('a.md', md, opts);
  assert.deepEqual(
    doc.references.map((r) => `${r.kind}:${r.target}`).sort(),
    ['anchor:missing', 'id:REQ-9', 'section:2'],
  );
});

test('csv: RFC 4180 quoting, multi-line cells and positions', () => {
  const rows = parseCsvRows('a,b\n"x, y","line1\nline2 ""q"""\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[1][0].value, 'x, y');
  assert.equal(rows[1][1].value, 'line1\nline2 "q"');
  assert.equal(rows[1][1].line, 2);
  assert.equal(rows[1][1].column, 9);
});

test('csv: Jira export becomes stories with criteria', () => {
  const csv = 'Issue key,Issue Type,Summary,Description,Acceptance Criteria\nAB-1,Story,Login,"As a member, I want to log in, so that I see my orders.","- Wrong password shows an error\n- Correct password opens the dashboard"\nAB-2,Story,Logout,,\n';
  const doc = parseDocument('j.csv', csv, opts);
  assert.equal(doc.stories.length, 2);
  assert.equal(doc.stories[0].id, 'AB-1');
  assert.equal(doc.stories[0].criteria.length, 2);
  assert.equal(doc.stories[1].statement, null);
  assert.deepEqual(doc.definitions.map((d) => d.id), ['AB-1', 'AB-2']);
});

test('csv: custom column names via options', () => {
  const csv = 'Key,Title,Body\nX-1,Thing,The system shall do the thing quickly.\n';
  const doc = parseDocument('j.csv', csv, { ...opts, csv: { summary: ['Title'], description: ['Body'], id: ['Key'] } });
  assert.equal(doc.units.filter((u) => u.kind === 'requirement').length, 1);
});

test('csv: missing columns produce a fatal message', () => {
  const doc = parseDocument('j.csv', 'foo,bar\n1,2\n', opts);
  assert.match(String(doc.fatal), /no summary\/description column/);
});

test('feature: narrative becomes a story; background and scenarios parsed', () => {
  const src = 'Feature: Search\n  As a buyer\n  I want to search\n  So that I find things\n\n  Background:\n    Given a catalogue\n\n  Scenario: Hit\n    When I search "lamp"\n    Then I see 3 results\n    And the first is "Desk lamp"\n';
  const doc = parseDocument('s.feature', src, opts);
  assert.equal(doc.stories.length, 1);
  assert.equal(doc.scenarios.length, 2);
  assert.equal(doc.scenarios[0].background, true);
  assert.deepEqual(doc.scenarios[1].steps.map((s) => s.keyword), ['When', 'Then', 'And']);
});

test('sentence splitter keeps abbreviations and decimals together', () => {
  const t = 'The system shall support e.g. CSV files. Version 2.5 is required. Done!';
  const spans = splitSentences(t).map((s) => t.slice(s.start, s.end));
  assert.deepEqual(spans, ['The system shall support e.g. CSV files.', 'Version 2.5 is required.', 'Done!']);
});
