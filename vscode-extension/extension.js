'use strict';
// reqlint VS Code extension: runs the reqlint core engine in-process (no network,
// no child processes) and shows diagnostics with quick fixes.

const vscode = require('vscode');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');
const { toDiagnosticSpecs, disableComment, fixTitle, ruleActionTitles } = require('./lib/convert.js');

/** @type {vscode.DiagnosticCollection} */
let collection;
/** @type {any} */
let core = null;
/** @type {Map<string, Promise<any>>} linter per config location */
const linters = new Map();
/** @type {WeakMap<vscode.Diagnostic, any>} */
const specs = new WeakMap();
/** @type {Map<string, NodeJS.Timeout>} */
const timers = new Map();

async function loadCore() {
  if (core) return core;
  const candidates = [path.join(__dirname, 'core', 'src', 'index.js'), path.join(__dirname, '..', 'src', 'index.js')];
  const found = candidates.find((p) => fs.existsSync(p));
  if (!found) throw new Error('reqlint core not found. Run "npm run sync-core" in vscode-extension/.');
  core = await import(pathToFileURL(found).href);
  return core;
}

/** @param {vscode.TextDocument} doc */
async function linterFor(doc) {
  const c = await loadCore();
  const dir = path.dirname(doc.uri.fsPath);
  const cfg = vscode.workspace.getConfiguration('reqlint');
  const preset = cfg.get('preset') || undefined;
  const configFile = c.findConfigFile(dir);
  const key = `${configFile || dir}|${preset || ''}`;
  if (!linters.has(key)) {
    linters.set(key, c.createLinter({ cwd: configFile ? path.dirname(configFile) : dir, preset }));
  }
  return linters.get(key);
}

/** @param {vscode.TextDocument} doc */
function shouldLint(doc) {
  const cfg = vscode.workspace.getConfiguration('reqlint');
  if (!cfg.get('enable', true) || doc.uri.scheme !== 'file') return false;
  const langs = /** @type {string[]} */ (cfg.get('languages', []));
  return langs.includes(doc.languageId) || /\.(md|markdown|txt|feature|csv)$/i.test(doc.fileName);
}

/** @param {vscode.TextDocument} doc */
async function lint(doc) {
  if (!shouldLint(doc)) return;
  try {
    const linter = await linterFor(doc);
    const result = linter.lintText(doc.getText(), doc.uri.fsPath);
    const diagnostics = toDiagnosticSpecs(result.messages).map((s) => {
      const range = new vscode.Range(s.range.startLine, s.range.startChar, s.range.endLine, s.range.endChar);
      const d = new vscode.Diagnostic(range, s.message, s.severity === 'error' ? vscode.DiagnosticSeverity.Error : vscode.DiagnosticSeverity.Warning);
      d.source = 'reqlint';
      d.code = s.docsUrl ? { value: s.code, target: vscode.Uri.parse(s.docsUrl) } : s.code;
      specs.set(d, s);
      return d;
    });
    collection.set(doc.uri, diagnostics);
  } catch (err) {
    linters.clear();
    vscode.window.setStatusBarMessage(`reqlint could not lint this file: ${err && err.message ? err.message : err}`, 5000);
  }
}

/** @param {vscode.TextDocument} doc */
function schedule(doc) {
  const key = doc.uri.toString();
  clearTimeout(timers.get(key));
  timers.set(key, setTimeout(() => lint(doc), 300));
}

/** @type {vscode.CodeActionProvider} */
const actions = {
  provideCodeActions(doc, _range, context) {
    /** @type {vscode.CodeAction[]} */
    const out = [];
    for (const d of context.diagnostics) {
      if (d.source !== 'reqlint') continue;
      const s = specs.get(d);
      if (!s) continue;
      if (s.fix) {
        const range = new vscode.Range(s.fix.range.startLine, s.fix.range.startChar, s.fix.range.endLine, s.fix.range.endChar);
        const a = new vscode.CodeAction(fixTitle(doc.getText(range), s.fix.text), vscode.CodeActionKind.QuickFix);
        a.edit = new vscode.WorkspaceEdit();
        a.edit.replace(doc.uri, range, s.fix.text);
        a.diagnostics = [d];
        a.isPreferred = true;
        out.push(a);
      }
      const titles = s.ruleId ? ruleActionTitles(s.ruleId, s.ruleName) : null;
      if (s.ruleId && titles) {
        const line = doc.lineAt(d.range.start.line);
        const indent = line.text.slice(0, line.firstNonWhitespaceCharacterIndex);
        const comment = disableComment(doc.fileName, s.ruleId, indent);
        if (comment) {
          const a = new vscode.CodeAction(titles.disable, vscode.CodeActionKind.QuickFix);
          a.edit = new vscode.WorkspaceEdit();
          a.edit.insert(doc.uri, new vscode.Position(d.range.start.line, 0), comment);
          a.diagnostics = [d];
          out.push(a);
        }
      }
      if (s.docsUrl && titles) {
        const a = new vscode.CodeAction(titles.docs, vscode.CodeActionKind.QuickFix);
        a.command = { command: 'vscode.open', title: titles.docs, arguments: [vscode.Uri.parse(s.docsUrl)] };
        out.push(a);
      }
    }
    return out;
  },
};

/** @param {vscode.ExtensionContext} context */
function activate(context) {
  collection = vscode.languages.createDiagnosticCollection('reqlint');
  context.subscriptions.push(
    collection,
    vscode.languages.registerCodeActionsProvider([{ scheme: 'file' }], actions, { providedCodeActionKinds: [vscode.CodeActionKind.QuickFix] }),
    vscode.workspace.onDidOpenTextDocument((d) => lint(d)),
    vscode.workspace.onDidSaveTextDocument((d) => {
      if (/\.reqlintrc(\.json)?$/.test(d.fileName)) {
        linters.clear();
        vscode.workspace.textDocuments.forEach((x) => lint(x));
      } else lint(d);
    }),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (vscode.workspace.getConfiguration('reqlint').get('run') === 'onType') schedule(e.document);
    }),
    vscode.workspace.onDidCloseTextDocument((d) => collection.delete(d.uri)),
    vscode.workspace.onDidChangeConfiguration((e) => {
      if (e.affectsConfiguration('reqlint')) {
        linters.clear();
        collection.clear();
        vscode.workspace.textDocuments.forEach((d) => lint(d));
      }
    }),
    vscode.commands.registerCommand('reqlint.lintActiveFile', () => {
      const ed = vscode.window.activeTextEditor;
      if (ed) lint(ed.document);
    }),
    vscode.commands.registerCommand('reqlint.clearDiagnostics', () => collection.clear()),
  );
  vscode.workspace.textDocuments.forEach((d) => lint(d));
}

function deactivate() {
  for (const t of timers.values()) clearTimeout(t);
}

module.exports = { activate, deactivate };
