import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildPrompt, collectRewriteItems, detectProvider, rewriteWithLlm, DEFAULT_ANTHROPIC_MODEL } from '../src/llm.js';
import { run } from '../src/cli.js';
import { fileURLToPath } from 'node:url';

test('provider detection from env vars', () => {
  assert.equal(detectProvider({ ANTHROPIC_API_KEY: 'k' }).name, 'anthropic');
  assert.equal(detectProvider({ ANTHROPIC_API_KEY: 'k' }).model, DEFAULT_ANTHROPIC_MODEL);
  assert.equal(detectProvider({ OPENAI_API_KEY: 'k', OPENAI_MODEL: 'm' }).url, 'https://api.openai.com/v1/chat/completions');
  assert.throws(() => detectProvider({ OPENAI_API_KEY: 'k', OPENAI_MODEL: 'm', OPENAI_BASE_URL: 'http://evil.example' }), /https/);
  assert.equal(detectProvider({ OPENAI_API_KEY: 'k', OPENAI_MODEL: 'm', OPENAI_BASE_URL: 'http://localhost:8080/v1' }).host, 'localhost:8080');
  assert.equal(detectProvider({ OLLAMA_HOST: 'localhost:11434', OLLAMA_MODEL: 'x' }).url, 'http://localhost:11434/api/chat');
  assert.throws(() => detectProvider({}), /No LLM provider/);
});

test('rewriteWithLlm sends only the requirement text and issues', async () => {
  /** @type {any[]} */
  const calls = [];
  const fetchImpl = /** @type {any} */ (
    async (/** @type {string} */ url, /** @type {any} */ init) => {
      calls.push({ url, init });
      return { ok: true, json: async () => ({ content: [{ type: 'text', text: 'The portal shall respond within <N> ms.' }] }) };
    }
  );
  const provider = detectProvider({ ANTHROPIC_API_KEY: 'secret' });
  const item = { filePath: '/x/a.md', line: 3, text: 'The portal shall be fast.', issues: ['REQ004 unmeasurable-performance: "fast" has no measurable bound'] };
  const [res] = await rewriteWithLlm([item], { provider, fetchImpl });
  assert.equal(res.suggestion, 'The portal shall respond within <N> ms.');
  const body = JSON.parse(calls[0].init.body);
  assert.equal(body.messages[0].content, buildPrompt(item));
  assert.ok(!calls[0].init.body.includes('/x/a.md'));
  assert.equal(calls[0].init.headers['x-api-key'], 'secret');
});

test('rewriteWithLlm reports HTTP errors without throwing', async () => {
  const provider = detectProvider({ OLLAMA_HOST: 'http://127.0.0.1:11434', OLLAMA_MODEL: 'm' });
  const fetchImpl = /** @type {any} */ (async () => ({ ok: false, status: 500 }));
  const [res] = await rewriteWithLlm([{ filePath: 'a', line: 1, text: 't', issues: [] }], { provider, fetchImpl });
  assert.equal(res.error, 'HTTP 500');
});

test('collectRewriteItems groups messages by line and caps the count', () => {
  const results = [
    {
      filePath: 'a.md',
      errorCount: 2,
      warningCount: 0,
      stats: { requirements: 1, stories: 0, criteria: 0, scenarios: 0 },
      messages: [
        { ruleId: 'REQ004', ruleName: 'x', severity: /** @type {2} */ (2), message: 'm1', line: 1, column: 1, endLine: 1, endColumn: 1 },
        { ruleId: 'REQ001', ruleName: 'y', severity: /** @type {2} */ (2), message: 'm2', line: 1, column: 5, endLine: 1, endColumn: 1 },
      ],
    },
  ];
  const items = collectRewriteItems(results, new Map([['a.md', ['- The portal shall be fast.']]]), 5);
  assert.equal(items.length, 1);
  assert.equal(items[0].text, 'The portal shall be fast.');
  assert.equal(items[0].issues.length, 2);
});

test('CLI --llm labels output as AI-generated and announces what is sent', async () => {
  const root = fileURLToPath(new URL('..', import.meta.url));
  let out = '';
  let err = '';
  const fetchImpl = /** @type {any} */ (async () => ({ ok: true, json: async () => ({ content: [{ type: 'text', text: 'REWRITE' }] }) }));
  await run(['--no-config', 'examples/messy-brd.md', '--llm', '--llm-max', '2'], {
    cwd: root,
    stdout: (s) => (out += s),
    stderr: (s) => (err += s),
    env: { ANTHROPIC_API_KEY: 'k' },
    isTTY: false,
    fetchImpl,
  });
  assert.match(err, /sending 2 flagged requirement line\(s\)/);
  assert.match(out, /AI-generated, NOT deterministic/);
  assert.match(out, /\+ REWRITE/);
});
