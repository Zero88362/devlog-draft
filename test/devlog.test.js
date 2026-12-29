'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { categorize, parseLog, summarize, renderMarkdown, renderBbcode } = require('../src/index');
const { parseArgs } = require('../src/cli');

const SAMPLE = [
  'a1b2c3d\t2026-12-20\tHenry\tfeat: add grappling hook',
  'b2c3d4e\t2026-12-21\tHenry\tfix(combat): boss stops chasing through walls',
  'c3d4e5f\t2026-12-22\tHenry\tart: new moon station tileset',
  'd4e5f6a\t2026-12-22\tHenry\tbalance: lower turret damage',
  'e5f6a7b\t2026-12-23\tHenry\tperf: halve room loading time',
  'f6a7b8c\t2026-12-23\tHenry\tchore: update CI cache',
  'a7b8c9d\t2026-12-24\tHenry\tRework the tutorial flow',
].join('\n');

test('categorize maps conventional prefixes', () => {
  assert.equal(categorize('feat: x').category, 'features');
  assert.equal(categorize('fix(ui): y').category, 'fixes');
  assert.equal(categorize('audio: z').category, 'art');
  assert.equal(categorize('random subject').category, 'other');
  assert.equal(categorize('feat: add hook').text, 'Add hook');
});

test('parseLog parses git log lines', () => {
  const commits = parseLog(SAMPLE);
  assert.equal(commits.length, 7);
  assert.equal(commits[0].hash, 'a1b2c3d');
  assert.equal(commits[1].category, 'fixes');
});

test('summarize counts and dates', () => {
  const s = summarize(parseLog(SAMPLE));
  assert.equal(s.total, 7);
  assert.equal(s.from, '2026-12-20');
  assert.equal(s.to, '2026-12-24');
  assert.deepEqual(s.authors, ['Henry']);
});

test('markdown draft has sections and TODOs', () => {
  const md = renderMarkdown(parseLog(SAMPLE), { game: 'Lunarift', title: 'December update' });
  assert.match(md, /# Lunarift — December update/);
  assert.match(md, /## New features/);
  assert.match(md, /- Add grappling hook/);
  assert.match(md, /TODO/);
});

test('bbcode draft uses Steam tags', () => {
  const bb = renderBbcode(parseLog(SAMPLE), { game: 'Lunarift' });
  assert.match(bb, /\[h1\]Lunarift/);
  assert.match(bb, /\[list\]/);
  assert.match(bb, /\[\*\]Add grappling hook/);
});

test('parseArgs validates options', () => {
  assert.equal(parseArgs(['--format', 'bbcode']).format, 'bbcode');
  assert.throws(() => parseArgs(['--nope']), /Unknown option/);
  assert.throws(() => parseArgs(['--from']), /Missing value/);
});

test('CLI end-to-end with --input and --output', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devlog-draft-'));
  const input = path.join(dir, 'log.txt');
  const output = path.join(dir, 'draft.md');
  fs.writeFileSync(input, SAMPLE);
  execFileSync(process.execPath, [path.join(__dirname, '..', 'src', 'cli.js'), '--input', input, '--output', output, '--game', 'Lunarift']);
  assert.match(fs.readFileSync(output, 'utf8'), /Lunarift/);
});

test('CLI exits 1 on empty range', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'devlog-draft-'));
  const input = path.join(dir, 'empty.txt');
  fs.writeFileSync(input, '');
  assert.throws(() => execFileSync(process.execPath, [path.join(__dirname, '..', 'src', 'cli.js'), '--input', input], { stdio: 'pipe' }));
});
