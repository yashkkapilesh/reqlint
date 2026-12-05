// Command-line interface. Exit codes follow ESLint:
//   0 = no errors (and warnings within --max-warnings)
//   1 = lint errors, or too many warnings
//   2 = configuration or usage error

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ConfigError, describeConfig } from './config.js';
import { createLinter } from './index.js';
import { getFormatter } from './formatters/index.js';
import { badgeData, staticBadgeUrl } from './formatters/badge.js';
import { collectRewriteItems, detectProvider, rewriteWithLlm } from './llm.js';

export const PACKAGE_ROOT = fileURLToPath(new URL('..', import.meta.url));
const pkg = JSON.parse(readFileSync(join(PACKAGE_ROOT, 'package.json'), 'utf8'));
export const VERSION = pkg.version;

export const HELP = `reqlint ${VERSION}: ESLint for requirements

Usage: reqlint [options] [file|dir|glob ...]

Lints Markdown (.md), text (.txt), Gherkin (.feature) and Jira/Linear CSV exports (.csv)
for vague words, missing acceptance criteria, compound and untestable requirements,
and EARS/INCOSE structure. Deterministic: same input, same output. No network by default.

Output:
  -f, --format <name>       stylish (default) | json | sarif | markdown | github | html | svg | badge
  -o, --output-file <path>  Write the report to a file instead of stdout
      --fix-suggestions     Show deterministic rewrite hints and draft rewrites
      --html [file]         Also write an HTML report        (default reqlint-report.html)
      --svg [file]          Also write an SVG summary card   (default reqlint-card.svg)
      --sarif [file]        Also write SARIF 2.1.0           (default reqlint.sarif)
      --badge [file]        Also write shields.io endpoint JSON (default reqlint-badge.json)
      --md-report <file>    Also write a Markdown report (e.g. for $GITHUB_STEP_SUMMARY)
      --quiet               Report errors only
      --color, --no-color   Force or disable colours

Gating:
      --max-warnings <n>    Exit 1 when warnings exceed n (default: -1, unlimited)

Configuration:
  -c, --config <path>       Use this config file instead of searching for .reqlintrc.json
      --no-config           Ignore .reqlintrc.json files
      --preset <name>       recommended | strict
      --rule <ID:severity>  Override a rule, e.g. --rule REQ021:off (repeatable)
      --ignore-pattern <g>  Ignore files matching a glob (repeatable)
      --no-inline-config    Ignore <!-- reqlint-disable --> comments
      --rulesdir <dir>      Load extra rule modules from a directory (runs that JavaScript locally)

Input:
      --stdin               Read text from stdin
      --stdin-filename <f>  File name used for stdin (decides the parser, default stdin.md)

LLM (optional, bring your own key, off by default):
      --llm                 Ask an LLM for rewrites of flagged requirements. Sends ONLY the flagged
                            requirement lines and rule messages to the provider chosen by env vars:
                            ANTHROPIC_API_KEY | OPENAI_API_KEY (+OPENAI_BASE_URL, OPENAI_MODEL) | OLLAMA_HOST (+OLLAMA_MODEL)
      --llm-provider <name> anthropic | openai | ollama
      --llm-max <n>         Maximum requirements to send (default 10)

Other:
      --demo                Keyless demo on the bundled example documents
      --list-rules          List all rules with default severities
      --print-config        Print the resolved configuration as JSON
      --init                Create a starter .reqlintrc.json in the current directory
  -v, --version             Print version
  -h, --help                Show this help

Examples:
  npx reqlint docs/**/*.md
  npx reqlint "specs/**/*.{md,feature}" --max-warnings 0
  npx reqlint jira-export.csv --format markdown -o reqlint.md
  npx reqlint docs --format sarif -o reqlint.sarif --badge
`;

const STARTER_CONFIG = {
  extends: 'reqlint:recommended',
  rules: {
    'ears-conformance': 'warn',
    'missing-id': ['warn', { onlyIfDocumentUsesIds: true }],
    'long-sentence': ['warn', { maxWords: 35 }],
  },
  words: { vague: [], subjective: [] },
  allowWords: [],
  ignorePatterns: ['node_modules/**', 'CHANGELOG.md'],
  csv: { summary: ['Summary'], description: ['Description'], acceptanceCriteria: ['Acceptance Criteria'] },
};

/**
 * @typedef {{
 *   patterns: string[], format: string, outputFile?: string, config?: string, useConfig: boolean, preset?: string,
 *   rules: string[], ignore: string[], inlineConfig: boolean, rulesDirs: string[], maxWarnings: number, quiet: boolean,
 *   fixSuggestions: boolean, llm: boolean, llmProvider?: string, llmMax: number, html?: string, svg?: string, sarif?: string,
 *   badge?: string, mdReport?: string, stdin: boolean, stdinFilename: string, demo: boolean, listRules: boolean, printConfig: boolean,
 *   init: boolean, color?: boolean, version: boolean, help: boolean,
 * }} CliOptions
 */

export class UsageError extends Error {}

/**
 * Parse argv into options.
 * @param {string[]} argv
 * @returns {CliOptions}
 */
export function parseArgs(argv) {
  /** @type {CliOptions} */
  const o = {
    patterns: [],
    format: 'stylish',
    useConfig: true,
    rules: [],
    ignore: [],
    inlineConfig: true,
    rulesDirs: [],
    maxWarnings: -1,
    quiet: false,
    fixSuggestions: false,
    llm: false,
    llmMax: 10,
    stdin: false,
    stdinFilename: 'stdin.md',
    demo: false,
    listRules: false,
    printConfig: false,
    init: false,
    version: false,
    help: false,
  };
  const args = [...argv];
  /** @param {string} name */
  const value = (name) => {
    const v = args.shift();
    if (v === undefined || (v.startsWith('-') && v !== '-' && !/^-\d+$/.test(v))) throw new UsageError(`${name} requires a value`);
    return v;
  };
  /**
   * Optional-value flag: takes the next arg only if it has the expected extension.
   * @param {string} ext
   * @param {string} fallback
   */
  const optionalFile = (ext, fallback) => {
    const next = args[0];
    if (next !== undefined && !next.startsWith('-') && next.toLowerCase().endsWith(ext)) return /** @type {string} */ (args.shift());
    return fallback;
  };
  while (args.length) {
    let a = /** @type {string} */ (args.shift());
    if (a === '--') {
      o.patterns.push(...args.splice(0));
      break;
    }
    const eq = a.match(/^(--[\w-]+)=(.*)$/);
    if (eq) {
      a = eq[1];
      args.unshift(eq[2]);
      if (['--html', '--svg', '--sarif', '--badge'].includes(a)) {
        const v = /** @type {string} */ (args.shift());
        if (a === '--html') o.html = v;
        if (a === '--svg') o.svg = v;
        if (a === '--sarif') o.sarif = v;
        if (a === '--badge') o.badge = v;
        continue;
      }
    }
    switch (a) {
      case '-f':
      case '--format':
        o.format = value(a);
        break;
      case '-o':
      case '--output-file':
        o.outputFile = value(a);
        break;
      case '-c':
      case '--config':
        o.config = value(a);
        break;
      case '--no-config':
      case '--no-eslintrc':
        o.useConfig = false;
        break;
      case '--preset':
        o.preset = value(a);
        break;
      case '--rule':
        o.rules.push(value(a));
        break;
      case '--ignore-pattern':
        o.ignore.push(value(a));
        break;
      case '--no-inline-config':
        o.inlineConfig = false;
        break;
      case '--rulesdir':
        o.rulesDirs.push(value(a));
        break;
      case '--max-warnings': {
        const n = Number(value(a));
        if (!Number.isInteger(n)) throw new UsageError('--max-warnings expects an integer');
        o.maxWarnings = n;
        break;
      }
      case '--quiet':
        o.quiet = true;
        break;
      case '--fix-suggestions':
        o.fixSuggestions = true;
        break;
      case '--llm':
        o.llm = true;
        break;
      case '--llm-provider':
        o.llmProvider = value(a);
        break;
      case '--llm-max': {
        const n = Number(value(a));
        if (!Number.isInteger(n) || n < 1) throw new UsageError('--llm-max expects a positive integer');
        o.llmMax = n;
        break;
      }
      case '--html':
        o.html = optionalFile('.html', 'reqlint-report.html');
        break;
      case '--svg':
        o.svg = optionalFile('.svg', 'reqlint-card.svg');
        break;
      case '--sarif':
        o.sarif = optionalFile('.sarif', 'reqlint.sarif');
        break;
      case '--badge':
        o.badge = optionalFile('.json', 'reqlint-badge.json');
        break;
      case '--md-report':
        o.mdReport = value(a);
        break;
      case '--stdin':
        o.stdin = true;
        break;
      case '--stdin-filename':
        o.stdinFilename = value(a);
        break;
      case '--demo':
        o.demo = true;
        break;
      case '--list-rules':
        o.listRules = true;
        break;
      case '--print-config':
        o.printConfig = true;
        break;
      case '--init':
        o.init = true;
        break;
      case '--color':
        o.color = true;
        break;
      case '--no-color':
        o.color = false;
        break;
      case '-v':
      case '--version':
        o.version = true;
        break;
      case '-h':
      case '--help':
        o.help = true;
        break;
      default:
        if (a.startsWith('-') && a !== '-') throw new UsageError(`Unknown option ${a} (see --help)`);
        o.patterns.push(a);
    }
  }
  return o;
}

/**
 * @param {string} path
 * @param {string} content
 */
function writeOut(path, content) {
  const abs = resolve(path);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content);
}

/** @returns {Promise<string>} */
async function readStdin() {
  const chunks = [];
  let size = 0;
  for await (const chunk of process.stdin) {
    size += chunk.length;
    if (size > 10 * 1024 * 1024) throw new UsageError('stdin input is larger than 10 MB');
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString('utf8');
}

/**
 * Run the CLI.
 * @param {string[]} argv
 * @param {{ stdout?: (s: string) => void, stderr?: (s: string) => void, cwd?: string, env?: Record<string, string | undefined>, isTTY?: boolean, fetchImpl?: typeof fetch }} [io]
 * @returns {Promise<number>} exit code
 */
export async function run(argv, io = {}) {
  const stdout = io.stdout || ((s) => process.stdout.write(s));
  const stderr = io.stderr || ((s) => process.stderr.write(s));
  const cwd = io.cwd || process.cwd();
  const env = io.env || process.env;
  let o;
  try {
    o = parseArgs(argv);
  } catch (err) {
    stderr(`reqlint: ${/** @type {Error} */ (err).message}\n`);
    return 2;
  }
  if (o.help) {
    stdout(HELP);
    return 0;
  }
  if (o.version) {
    stdout(`${VERSION}\n`);
    return 0;
  }
  if (o.init) {
    const target = join(cwd, '.reqlintrc.json');
    if (existsSync(target)) {
      stderr(`reqlint: ${target} already exists\n`);
      return 2;
    }
    writeFileSync(target, `${JSON.stringify(STARTER_CONFIG, null, 2)}\n`);
    stdout(`Created ${target}\n`);
    return 0;
  }
  try {
    const demo = o.demo;
    const linterCwd = demo ? PACKAGE_ROOT : cwd;
    const linter = await createLinter({
      cwd: linterCwd,
      configFile: demo ? null : o.config,
      useConfigFile: demo ? false : o.useConfig,
      preset: o.preset,
      ruleOverrides: o.rules,
      ignorePatterns: o.ignore,
      rulesDirs: o.rulesDirs.map((d) => resolve(cwd, d)),
      inlineConfig: o.inlineConfig,
    });
    if (o.listRules) {
      for (const r of linter.registry.rules) {
        const s = linter.config.rules.get(r.meta.id);
        const sev = s ? ['off', 'warn', 'error'][s.severity] : 'off';
        stdout(`${r.meta.id}  ${r.meta.name.padEnd(30)} ${sev.padEnd(6)} ${r.meta.description}\n`);
      }
      return 0;
    }
    if (o.printConfig) {
      stdout(`${JSON.stringify(describeConfig(linter.config, linter.registry), null, 2)}\n`);
      return 0;
    }

    let results;
    if (o.stdin) {
      const text = await readStdin();
      results = [linter.lintText(text, resolve(cwd, o.stdinFilename))];
    } else {
      const patterns = demo ? ['examples/messy-brd.md', 'examples/jira-export.csv', 'examples/checkout.feature', 'examples/clean-ears-spec.md'] : o.patterns;
      if (!patterns.length) {
        stderr('reqlint: no files given. Try "reqlint docs/**/*.md", "reqlint --demo" or "reqlint --help".\n');
        return 2;
      }
      const out = linter.lintFiles(patterns);
      for (const u of out.unmatched) stderr(`reqlint: no supported files match "${u}"\n`);
      if (!out.results.length) {
        stderr('reqlint: nothing to lint.\n');
        return 2;
      }
      results = out.results;
    }
    if (demo) stderr('reqlint demo: linting the bundled examples with the recommended preset (keyless, nothing leaves your machine)\n');

    if (o.quiet) {
      results = results.map((r) => {
        const messages = r.messages.filter((m) => m.severity === 2);
        return { ...r, messages, warningCount: 0 };
      });
    }
    /** @type {Map<string, string[]>} */
    const sources = new Map();
    for (const r of results) {
      try {
        sources.set(r.filePath, readFileSync(r.filePath, 'utf8').split(/\r?\n/));
      } catch {
        sources.set(r.filePath, []);
      }
    }
    const ctx = {
      cwd: linterCwd,
      version: VERSION,
      rules: linter.registry.rules,
      sources,
      color: o.outputFile ? false : (o.color ?? (io.isTTY ?? process.stdout.isTTY) ?? false) && !env.NO_COLOR,
      fixSuggestions: o.fixSuggestions,
      preset: linter.config.preset,
    };
    const report = getFormatter(o.format)(results, ctx);
    if (o.outputFile) writeOut(resolve(cwd, o.outputFile), report);
    else stdout(report);

    const plain = { ...ctx, color: false };
    if (o.html) writeOut(resolve(cwd, o.html), getFormatter('html')(results, plain));
    if (o.svg) writeOut(resolve(cwd, o.svg), getFormatter('svg')(results, plain));
    if (o.sarif) writeOut(resolve(cwd, o.sarif), getFormatter('sarif')(results, plain));
    if (o.mdReport) writeOut(resolve(cwd, o.mdReport), getFormatter('markdown')(results, plain));
    if (o.badge) {
      const data = badgeData(results);
      writeOut(resolve(cwd, o.badge), `${JSON.stringify(data)}\n`);
      stderr(`reqlint: badge written to ${o.badge}. Static badge: ![reqlint](${staticBadgeUrl(data)})\n`);
    }

    if (o.llm) {
      const machine = !['stylish', 'markdown', 'md'].includes(o.format) || !!o.outputFile;
      const print = machine ? stderr : stdout;
      const provider = detectProvider(env, o.llmProvider);
      const items = collectRewriteItems(results, sources, o.llmMax);
      if (items.length) {
        stderr(`reqlint: sending ${items.length} flagged requirement line(s) and their rule messages to ${provider.host} (${provider.name}). No other content is sent.\n`);
        const rewrites = await rewriteWithLlm(items, { provider, fetchImpl: io.fetchImpl });
        print(`\nLLM rewrite suggestions (${provider.name}, model ${provider.model}). AI-generated, NOT deterministic; review before use:\n`);
        for (const r of rewrites) {
          print(`\n  ${ctx.cwd ? r.item.filePath.replace(`${ctx.cwd}/`, '') : r.item.filePath}:${r.item.line}\n    - ${r.item.text}\n`);
          print(r.suggestion ? `    + ${r.suggestion.replace(/\n/g, '\n      ')}\n` : `    ! ${r.error}\n`);
        }
      }
    }

    const errors = results.reduce((n, r) => n + r.errorCount, 0);
    const warnings = results.reduce((n, r) => n + r.warningCount, 0);
    if (demo) return 0;
    if (errors > 0) return 1;
    if (o.maxWarnings >= 0 && warnings > o.maxWarnings) {
      stderr(`reqlint found too many warnings (maximum: ${o.maxWarnings}).\n`);
      return 1;
    }
    return 0;
  } catch (err) {
    if (err instanceof ConfigError || err instanceof UsageError) {
      stderr(`reqlint: ${err.message}\n`);
      return 2;
    }
    stderr(`reqlint: ${/** @type {Error} */ (err).message}\n`);
    return 2;
  }
}
