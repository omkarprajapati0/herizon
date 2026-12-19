// Syntax-checks every JS source file with the project's own Babel parser.
// Runs without an emulator: catches broken JSX/imports syntax fast.
const fs = require('node:fs');
const path = require('node:path');
const { parse } = require('@babel/parser');

const roots = ['src', 'index.js', 'App.js'];
let failures = 0;
let count = 0;

function check(file) {
  const code = fs.readFileSync(file, 'utf8');
  count += 1;
  try {
    const ast = parse(code, {
      sourceType: 'module',
      plugins: ['jsx'],
    });
    require('@babel/traverse').default(ast, {
      JSXOpeningElement(path) {
        let tag = path.node.name;
        while (tag.type === 'JSXMemberExpression') tag = tag.object;
        if (/^[A-Z]/.test(tag.name) && !path.scope.hasBinding(tag.name)) {
          throw new Error(`Undefined JSX component ${tag.name} at line ${tag.loc.start.line}`);
        }
      },
    });
  } catch (e) {
    failures += 1;
    console.error(`FAIL ${file}: ${e.message}`);
  }
}

function walk(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'node_modules') continue;
      walk(full);
    } else if (/\.(js|jsx)$/.test(entry.name)) {
      check(full);
    }
  }
}

for (const root of roots) {
  const full = path.join(__dirname, '..', root);
  if (!fs.existsSync(full)) continue;
  if (fs.statSync(full).isDirectory()) walk(full);
  else check(full);
}

console.log(`checked ${count} files, ${failures} failures`);
process.exit(failures ? 1 : 0);
