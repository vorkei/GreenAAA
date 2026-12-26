// Samostatný proces: typová kontrola vygenerovaných súborov v pamäti. Kód používateľa sa nespúšťa.
// Čítanie zo súborového systému je povolené iba pre knižnice TypeScriptu; súbory servera sa nečítajú.
import ts from 'typescript';
import fs from 'node:fs';
import path from 'node:path';

const VROOT = '/__project__';
const AMBIENT = VROOT + '/__ambient__.d.ts';
const libDir = path.dirname(ts.getDefaultLibFilePath({}));

let input = '';
process.stdin.setEncoding('utf8');
for await (const chunk of process.stdin) input += chunk;
const { files, ambientModules } = JSON.parse(input);

const memory = new Map();
for (const f of files) memory.set(VROOT + '/' + f.path, f.content);
memory.set(AMBIENT, ambientModules.map(m => `declare module ${JSON.stringify(m)};`).join('\n') + '\n');
const reads = new Set();

function readText(name) {
  if (memory.has(name)) { reads.add('memory'); return memory.get(name); }
  if (name.startsWith(libDir + path.sep)) {
    reads.add('typescript-lib');
    try { return fs.readFileSync(name, 'utf8'); } catch { return undefined; }
  }
  return undefined; // absolútne cesty, ../ a /// <reference> mimo projektu sa nečítajú
}

const options = {
  target: ts.ScriptTarget.ES2022,
  module: ts.ModuleKind.ESNext,
  moduleResolution: ts.ModuleResolutionKind.Bundler,
  jsx: ts.JsxEmit.ReactJSX,
  noEmit: true,
  strict: false,
  noImplicitAny: false,
  skipLibCheck: true,
  types: [],
  lib: ['lib.es2022.d.ts', 'lib.dom.d.ts'],
  isolatedModules: true,
};

const host = {
  getSourceFile(name, language) {
    const text = readText(name);
    return text === undefined ? undefined : ts.createSourceFile(name, text, language, true);
  },
  getDefaultLibFileName: o => ts.getDefaultLibFilePath(o),
  writeFile() {},
  getCurrentDirectory: () => VROOT,
  getCanonicalFileName: f => f,
  useCaseSensitiveFileNames: () => true,
  getNewLine: () => '\n',
  fileExists: name => readText(name) !== undefined,
  readFile: name => readText(name),
  directoryExists: d => d === VROOT || d.startsWith(VROOT + '/') || d === libDir,
  getDirectories: () => [],
};

// vite.config.ts importuje balík vite, ktorý overovacie prostredie nemá (má iba React typy). Aplikačný kód sa kontroluje celý.
const rootNames = [...memory.keys()].filter(k => /\.(tsx?|jsx?)$/.test(k) && k !== VROOT + '/vite.config.ts');
const program = ts.createProgram({ rootNames, options, host });
const all = [...program.getSyntacticDiagnostics(), ...program.getSemanticDiagnostics(), ...program.getGlobalDiagnostics(), ...program.getOptionsDiagnostics()];
const diagnostics = all
  .filter(d => d.file ? d.file.fileName.startsWith(VROOT + '/') && d.file.fileName !== AMBIENT : true)
  .map(d => {
    const pos = d.file && d.start !== undefined ? d.file.getLineAndCharacterOfPosition(d.start) : null;
    return {
      file: d.file ? d.file.fileName.slice(VROOT.length + 1) : '-',
      code: d.code,
      message: ts.flattenDiagnosticMessageText(d.messageText, '\n').slice(0, 300),
      line: pos ? pos.line + 1 : null,
    };
  });

/* Natívne dialógy (alert/confirm/prompt). Rozhoduje symbol z knižnice DOM, nie meno: vlastná funkcia confirm sa nehlási. */
const DIALOGS = new Set(['alert', 'confirm', 'prompt']);
const GLOBAL_OBJECTS = new Set(['window', 'self', 'globalThis', 'parent', 'top']);
// Zdrojové .js/.jsx súbory hlavný program nečíta (bez allowJs); pre túto kontrolu ich treba pridať.
const dialogProgram = rootNames.some(k => /\.jsx?$/.test(k)) ? ts.createProgram({ rootNames, options: { ...options, allowJs: true }, host }) : program;
const checker = dialogProgram.getTypeChecker();
const isLibSymbol = symbol => !!symbol?.declarations?.length && symbol.declarations.every(d => d.getSourceFile().fileName.startsWith(libDir + path.sep));

function isGlobalObject(node) {
  while (ts.isParenthesizedExpression(node) || ts.isAsExpression(node) || ts.isNonNullExpression(node) || ts.isSatisfiesExpression(node) || ts.isTypeAssertionExpression(node)) node = node.expression;
  if (!ts.isIdentifier(node) || !GLOBAL_OBJECTS.has(node.text)) return false;
  const symbol = checker.getSymbolAtLocation(node);
  return !symbol?.declarations?.length || isLibSymbol(symbol);
}
function isNativeDialog(node) {
  const parent = node.parent;
  if (ts.isStringLiteralLike(node)) return ts.isElementAccessExpression(parent) && parent.argumentExpression === node && isGlobalObject(parent.expression);
  if (ts.isPropertyAccessExpression(parent) && parent.name === node) return isGlobalObject(parent.expression);
  if (ts.isBindingElement(parent) && ts.isObjectBindingPattern(parent.parent) && (parent.propertyName ?? parent.name) === node) {
    const source = parent.parent.parent.initializer;
    return !!source && isGlobalObject(source);
  }
  return isLibSymbol(ts.isShorthandPropertyAssignment(parent) ? checker.getShorthandAssignmentValueSymbol(parent) : checker.getSymbolAtLocation(node));
}
const dialogs = [];
for (const sf of dialogProgram.getSourceFiles()) {
  if (!sf.fileName.startsWith(VROOT + '/') || sf.fileName === AMBIENT) continue;
  const visit = node => {
    if (ts.isTypeNode(node) || ts.isTypeOfExpression(node)) return;
    if ((ts.isIdentifier(node) || ts.isStringLiteralLike(node)) && DIALOGS.has(node.text) && isNativeDialog(node)) {
      let shown = node.parent;
      while (shown.parent && (ts.isParenthesizedExpression(shown.parent) || (ts.isCallExpression(shown.parent) && shown.parent.expression === shown))) shown = shown.parent;
      dialogs.push({
        file: sf.fileName.slice(VROOT.length + 1), kind: node.text,
        text: shown.getText(sf).replace(/\s+/g, ' ').slice(0, 200),
        line: sf.getLineAndCharacterOfPosition(node.getStart(sf)).line + 1,
      });
    }
    ts.forEachChild(node, visit);
  };
  visit(sf);
}
process.stdout.write(JSON.stringify({ diagnostics, reads: [...reads], dialogs }));
