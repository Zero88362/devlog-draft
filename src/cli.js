#!/usr/bin/env node
'use strict';
const fs = require('node:fs');
const { parseLog, readGitLog, RENDERERS } = require('./index');

const HELP = `devlog-draft — turn git history into a devlog / Steam news draft

Usage:
  devlog-draft [options]

Options:
  --from <ref>       Start ref (exclusive), e.g. last release tag
  --to <ref>         End ref (default HEAD)
  --since <date>     Only commits after this date (git --since)
  --until <date>     Only commits before this date
  --format <fmt>     markdown (default) | bbcode (Steam) | text
  --title <text>     Post title (default "Development update")
  --game <name>      Game name prefixed to the title
  --input <file>     Read git log output from a file instead of running git
  --output <file>    Write draft to a file instead of stdout
  --help             Show this help
  --version          Show version

Examples:
  devlog-draft --from v0.1.0 --game Lunarift
  devlog-draft --since "2 weeks ago" --format bbcode --output steam-news.txt
`;

function parseArgs(argv) {
  const opts = { format: 'markdown', title: 'Development update', game: '', to: 'HEAD' };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => { if (i + 1 >= argv.length) throw new Error(`Missing value for ${a}`); return argv[++i]; };
    switch (a) {
      case '--help': case '-h': opts.help = true; break;
      case '--version': case '-v': opts.version = true; break;
      case '--from': opts.from = next(); break;
      case '--to': opts.to = next(); break;
      case '--since': opts.since = next(); break;
      case '--until': opts.until = next(); break;
      case '--format': opts.format = next().toLowerCase(); break;
      case '--title': opts.title = next(); break;
      case '--game': opts.game = next(); break;
      case '--input': opts.input = next(); break;
      case '--output': case '-o': opts.output = next(); break;
      default: throw new Error(`Unknown option: ${a}`);
    }
  }
  return opts;
}

function main(argv = process.argv.slice(2)) {
  const opts = parseArgs(argv);
  if (opts.help) { process.stdout.write(HELP); return 0; }
  if (opts.version) { process.stdout.write(require('../package.json').version + '\n'); return 0; }
  const render = RENDERERS[opts.format];
  if (!render) throw new Error(`Unknown format: ${opts.format} (use markdown, bbcode, or text)`);
  const raw = opts.input ? fs.readFileSync(opts.input, 'utf8') : readGitLog(opts);
  const commits = parseLog(raw);
  if (!commits.length) { process.stderr.write('No commits found in the selected range.\n'); return 1; }
  const draft = render(commits, opts);
  if (opts.output) { fs.writeFileSync(opts.output, draft); process.stderr.write(`Wrote ${opts.output} (${commits.length} changes)\n`); }
  else process.stdout.write(draft);
  return 0;
}

if (require.main === module) {
  try { process.exitCode = main(); }
  catch (err) { process.stderr.write(`devlog-draft: ${err.message}\n`); process.exitCode = 1; }
}
module.exports = { parseArgs, main, HELP };
