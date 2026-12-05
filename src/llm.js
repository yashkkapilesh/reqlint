// Optional, opt-in LLM rewrites (bring your own key). Never used unless --llm is passed.
// Only the flagged requirement text and the rule messages are sent. Nothing else.

/**
 * @typedef {{ name: 'anthropic'|'openai'|'ollama', model: string, url: string, headers: Record<string, string>, host: string }} Provider
 * @typedef {{ filePath: string, line: number, text: string, issues: string[] }} RewriteItem
 * @typedef {{ item: RewriteItem, suggestion?: string, error?: string }} RewriteResult
 */

export const DEFAULT_ANTHROPIC_MODEL = 'claude-sonnet-5-5';

export const SYSTEM_PROMPT =
  'You are a senior business analyst. Rewrite the given requirement so that it fixes every listed issue. ' +
  'Prefer EARS patterns (The <system> shall ..., When <trigger>, the <system> shall ..., If <condition>, then the <system> shall ...). ' +
  'One requirement per line. Use <angle-bracket placeholders> for any number or name you do not know; never invent values. ' +
  'Return only the rewritten requirement text, no commentary.';

/**
 * Build the user prompt for one item. Exported so the README and tests can show exactly what is sent.
 * @param {RewriteItem} item
 */
export function buildPrompt(item) {
  return `Requirement:\n${item.text}\n\nIssues found by reqlint:\n${item.issues.map((i) => `- ${i}`).join('\n')}`;
}

/** @param {string} host */
function isLocal(host) {
  return /^(localhost|127\.0\.0\.1|\[::1\]|::1)$/i.test(host);
}

/**
 * Pick a provider from explicit choice or environment variables.
 * @param {Record<string, string | undefined>} env
 * @param {string} [explicit]
 * @returns {Provider}
 */
export function detectProvider(env, explicit) {
  const choice = explicit || (env.ANTHROPIC_API_KEY ? 'anthropic' : env.OPENAI_API_KEY ? 'openai' : env.OLLAMA_HOST ? 'ollama' : '');
  const override = env.REQLINT_LLM_MODEL;
  if (choice === 'anthropic') {
    if (!env.ANTHROPIC_API_KEY) throw new Error('ANTHROPIC_API_KEY is not set');
    return {
      name: 'anthropic',
      model: override || env.ANTHROPIC_MODEL || DEFAULT_ANTHROPIC_MODEL,
      url: 'https://api.anthropic.com/v1/messages',
      host: 'api.anthropic.com',
      headers: { 'content-type': 'application/json', 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01' },
    };
  }
  if (choice === 'openai') {
    if (!env.OPENAI_API_KEY) throw new Error('OPENAI_API_KEY is not set');
    const base = (env.OPENAI_BASE_URL || 'https://api.openai.com/v1').replace(/\/+$/, '');
    const u = new URL(base);
    if (u.protocol !== 'https:' && !isLocal(u.hostname)) throw new Error('OPENAI_BASE_URL must use https:// (plain http is only allowed for localhost)');
    const model = override || env.OPENAI_MODEL;
    if (!model) throw new Error('Set OPENAI_MODEL (or REQLINT_LLM_MODEL) to the model name your OpenAI-compatible endpoint serves');
    return {
      name: 'openai',
      model,
      url: `${base}/chat/completions`,
      host: u.host,
      headers: { 'content-type': 'application/json', authorization: `Bearer ${env.OPENAI_API_KEY}` },
    };
  }
  if (choice === 'ollama') {
    const raw = env.OLLAMA_HOST || 'http://localhost:11434';
    const u = new URL(/^https?:\/\//.test(raw) ? raw : `http://${raw}`);
    if (u.protocol !== 'https:' && !isLocal(u.hostname)) throw new Error('OLLAMA_HOST must be localhost or use https://');
    const model = override || env.OLLAMA_MODEL;
    if (!model) throw new Error('Set OLLAMA_MODEL (or REQLINT_LLM_MODEL) to a model you have pulled');
    return { name: 'ollama', model, url: `${u.origin}/api/chat`, host: u.host, headers: { 'content-type': 'application/json' } };
  }
  throw new Error('No LLM provider configured. Set ANTHROPIC_API_KEY, OPENAI_API_KEY (+ OPENAI_MODEL) or OLLAMA_HOST (+ OLLAMA_MODEL).');
}

/**
 * @param {Provider} p
 * @param {string} prompt
 */
function requestBody(p, prompt) {
  if (p.name === 'anthropic') {
    return { model: p.model, max_tokens: 400, system: SYSTEM_PROMPT, messages: [{ role: 'user', content: prompt }] };
  }
  const messages = [
    { role: 'system', content: SYSTEM_PROMPT },
    { role: 'user', content: prompt },
  ];
  if (p.name === 'openai') return { model: p.model, messages, max_tokens: 400, temperature: 0 };
  return { model: p.model, messages, stream: false, options: { temperature: 0 } };
}

/**
 * @param {Provider} p
 * @param {any} data
 * @returns {string}
 */
function extractText(p, data) {
  if (p.name === 'anthropic') return (data?.content || []).filter((c) => c.type === 'text').map((c) => c.text).join('').trim();
  if (p.name === 'openai') return String(data?.choices?.[0]?.message?.content || '').trim();
  return String(data?.message?.content || '').trim();
}

/**
 * Ask the provider for rewrites, one request per item.
 * @param {RewriteItem[]} items
 * @param {{ provider: Provider, fetchImpl?: typeof fetch, timeoutMs?: number }} opts
 * @returns {Promise<RewriteResult[]>}
 */
export async function rewriteWithLlm(items, opts) {
  const f = opts.fetchImpl || fetch;
  const timeout = opts.timeoutMs ?? 30000;
  /** @type {RewriteResult[]} */
  const out = [];
  for (const item of items) {
    try {
      const res = await f(opts.provider.url, {
        method: 'POST',
        headers: opts.provider.headers,
        body: JSON.stringify(requestBody(opts.provider, buildPrompt(item))),
        signal: AbortSignal.timeout(timeout),
      });
      if (!res.ok) {
        out.push({ item, error: `HTTP ${res.status}` });
        continue;
      }
      const text = extractText(opts.provider, await res.json());
      out.push(text ? { item, suggestion: text.slice(0, 2000) } : { item, error: 'empty response' });
    } catch (err) {
      out.push({ item, error: /** @type {Error} */ (err).name === 'TimeoutError' ? 'timed out' : /** @type {Error} */ (err).message });
    }
  }
  return out;
}

/**
 * Collect flagged requirement lines from results (one item per file+line).
 * @param {import('./engine.js').LintResult[]} results
 * @param {Map<string, string[]>} sources
 * @param {number} max
 * @returns {RewriteItem[]}
 */
export function collectRewriteItems(results, sources, max) {
  /** @type {RewriteItem[]} */
  const items = [];
  for (const r of results) {
    const lines = sources.get(r.filePath) || [];
    /** @type {Map<number, string[]>} */
    const byLine = new Map();
    for (const m of r.messages) {
      if (!m.ruleId || m.fatal) continue;
      const list = byLine.get(m.line) || [];
      list.push(`${m.ruleId} ${m.ruleName}: ${m.message}`);
      byLine.set(m.line, list);
    }
    for (const [line, issues] of byLine) {
      const text = (lines[line - 1] || '').replace(/^\s*(?:[-*+]|\d+[.)])\s+/, '').trim();
      if (!text) continue;
      items.push({ filePath: r.filePath, line, text, issues });
      if (items.length >= max) return items;
    }
  }
  return items;
}
