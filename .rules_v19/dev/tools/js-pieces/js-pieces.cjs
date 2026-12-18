#!/usr/bin/env node
'use strict';

const { run, VERSION } = require('./lib/runner.cjs');

const HELP = `JS piece converter ${VERSION}
Usage:
  node .rules/dev/tools/js-pieces/js-pieces.cjs check --root <project> --model <file.js.pieces.json>
  node .rules/dev/tools/js-pieces/js-pieces.cjs generate --root <project> --model <file.js.pieces.json> --out-dir <new-directory>
  node .rules/dev/tools/js-pieces/js-pieces.cjs update --root <project> --model <file.js.pieces.json> --update <update.json> --out-dir <new-directory>
  node .rules/dev/tools/js-pieces/js-pieces.cjs rebuild --root <project> --model <file.js.pieces.json> --out-dir <new-directory>
  node .rules/dev/tools/js-pieces/js-pieces.cjs case-report --root <project> --plan <case-plan.json> --out-dir <new-directory>

Output directories must be new directories inside the project, outside WebContent/.git.
The converter never overwrites product source or existing output.
`;

function main(argv, streams = { stdout: process.stdout, stderr: process.stderr }) {
  if (argv.length === 1 && ['--help', '-h'].includes(argv[0])) { streams.stdout.write(HELP); return 0; }
  if (argv.length === 1 && argv[0] === '--version') { streams.stdout.write(VERSION + '\n'); return 0; }
  const command = argv[0];
  const allowed = new Set(command === 'case-report' ? ['--root', '--plan', '--out-dir'] : ['--root', '--model', ...(command === 'update' ? ['--update'] : []), ...(['update', 'generate', 'rebuild'].includes(command) ? ['--out-dir'] : [])]);
  const parsed = {};
  try {
    if (!['check', 'generate', 'update', 'rebuild', 'case-report'].includes(command)) throw Error('unknown command');
    for (let index = 1; index < argv.length; index += 2) {
      const key = argv[index];
      if (!allowed.has(key) || Object.hasOwn(parsed, key) || !argv[index + 1] || argv[index + 1].startsWith('--')) throw Error('unknown, duplicate or incomplete option: ' + key);
      parsed[key] = argv[index + 1];
    }
    if (![...allowed].every(key => Object.hasOwn(parsed, key))) throw Error('missing required option');
  } catch (error) {
    streams.stderr.write(JSON.stringify({ success: false, kind: 'arguments', error: error.message }) + '\n');
    return 2;
  }
  try {
    if (command === 'case-report') {
      const { caseReport } = require('./lib/case-report.cjs');
      const result = caseReport({ root: parsed['--root'], plan: parsed['--plan'], outDir: parsed['--out-dir'] });
      streams.stdout.write(JSON.stringify(result.report, null, 2) + '\n');
      return result.payload.summary.complete ? 0 : 3;
    }
    const result = run({ command, root: parsed['--root'], model: parsed['--model'], update: parsed['--update'], outDir: parsed['--out-dir'] });
    streams.stdout.write(JSON.stringify(result.report, null, 2) + '\n');
    return 0;
  } catch (error) {
    streams.stderr.write(JSON.stringify(error.conversionReport || { success: false, kind: 'conversion', command, error: error.message, checkedAt: new Date().toISOString() }) + '\n');
    return 1;
  }
}

if (require.main === module) process.exitCode = main(process.argv.slice(2));
module.exports = { main };
