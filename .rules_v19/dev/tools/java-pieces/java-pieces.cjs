#!/usr/bin/env node
'use strict';
try {
  const args = process.argv.slice(2);
  if (args.length === 1 && args[0] === '--help') {
    console.log('java-pieces check|generate|update --root <project> --model <file.java.pieces.json> [--documentation <contracts.json>] [--update <patch.json>] [--out-dir <new directory>] [--java <java executable>]\njava-pieces case-report --root <project> --plan <case-plan.json> --out-dir <new directory> [--java <java executable>]\njava-pieces --version\nRequires Node.js 24 and JDK 21+; product syntax release is pinned to 14.');
  } else if (args.length === 1 && args[0] === '--version') console.log(require('./core.cjs').VERSION);
  else {
    const options = { command: args.shift() };
    const names = { '--root': 'root', '--model': 'model', '--update': 'update', '--out-dir': 'outDir', '--java': 'java', '--documentation':'documentation', '--plan':'plan' };
    for (let i = 0; i < args.length; i += 2) {
      const key = names[args[i]];
      if (!key || Object.hasOwn(options, key) || !args[i + 1] || args[i + 1].startsWith('--')) throw Object.assign(Error('Invalid or duplicate argument: ' + args[i]), { usage: true });
      options[key] = args[i + 1];
    }
    if(options.command==='case-report') {
      if(!options.root||!options.plan||!options.outDir||options.model||options.update||options.documentation)throw Object.assign(Error('Invalid case-report options; use --help'),{usage:true});
      const r=require('./case-report.cjs').caseReport(options);console.log(JSON.stringify(r.report,null,2));if(!r.payload.summary.complete)process.exitCode=3;
    } else {
      if (!['check', 'generate', 'update'].includes(options.command) || !options.root || !options.model || options.plan || (options.command !== 'check') !== Boolean(options.outDir) || (options.command === 'update') !== Boolean(options.update)) throw Object.assign(Error('Invalid command/options; use --help'), { usage: true });
      const r = require('./core.cjs').run(options); console.log(JSON.stringify(r.report, null, 2));
    }
  }
} catch (error) { console.error(JSON.stringify({ success: false, error: error.message })); process.exitCode = error.usage ? 2 : 1; }
