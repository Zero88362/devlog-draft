'use strict';
const { execFileSync } = require('node:child_process');

const CATEGORIES = [
  { id: 'features', title: 'New features', prefixes: ['feat', 'feature', 'add'] },
  { id: 'gameplay', title: 'Gameplay & balance', prefixes: ['gameplay', 'balance', 'tune', 'level'] },
  { id: 'art', title: 'Art & audio', prefixes: ['art', 'audio', 'sound', 'music', 'vfx', 'anim'] },
  { id: 'fixes', title: 'Fixes', prefixes: ['fix', 'bugfix', 'hotfix'] },
  { id: 'performance', title: 'Performance', prefixes: ['perf', 'optimize', 'optimise'] },
  { id: 'docs', title: 'Docs & community', prefixes: ['docs', 'doc', 'readme'] },
  { id: 'chore', title: 'Under the hood', prefixes: ['chore', 'refactor', 'build', 'ci', 'test', 'style'] },
];

function categorize(subject) {
  const m = /^([a-z]+)(?:\([^)]*\))?!?:\s*(.+)$/i.exec(subject.trim());
  if (m) {
    const type = m[1].toLowerCase();
    for (const cat of CATEGORIES) {
      if (cat.prefixes.includes(type)) return { category: cat.id, text: capitalize(m[2]) };
    }
  }
  return { category: 'other', text: capitalize(subject.trim()) };
}

function capitalize(s) { return s ? s[0].toUpperCase() + s.slice(1) : s; }

// Parse `git log --pretty=format:%h%x09%ad%x09%an%x09%s --date=short` output.
function parseLog(text) {
  return text.split('\n').filter(Boolean).map((line) => {
    const [hash, date, author, ...rest] = line.split('\t');
    const subject = rest.join('\t');
    const { category, text: clean } = categorize(subject || '');
    return { hash, date, author, subject, category, text: clean };
  }).filter((c) => c.subject);
}

function readGitLog({ cwd = '.', from, to = 'HEAD', since, until } = {}) {
  const range = from ? `${from}..${to}` : to;
  const args = ['log', range, '--pretty=format:%h%x09%ad%x09%an%x09%s', '--date=short', '--no-merges'];
  if (since) args.push(`--since=${since}`);
  if (until) args.push(`--until=${until}`);
  if (!from && !since) args.push('-n', '50');
  return execFileSync('git', args, { cwd, encoding: 'utf8' });
}

function summarize(commits) {
  const byCategory = {};
  for (const c of commits) (byCategory[c.category] ||= []).push(c);
  const authors = [...new Set(commits.map((c) => c.author).filter(Boolean))];
  const dates = commits.map((c) => c.date).filter(Boolean).sort();
  return { byCategory, authors, from: dates[0] || null, to: dates[dates.length - 1] || null, total: commits.length };
}

function orderedCategories(byCategory) {
  const order = [...CATEGORIES.map((c) => c.id), 'other'];
  return order.filter((id) => byCategory[id]?.length)
    .map((id) => ({ id, title: CATEGORIES.find((c) => c.id === id)?.title || 'Other changes', items: byCategory[id] }));
}

function renderMarkdown(commits, { title = 'Development update', game = '' } = {}) {
  const s = summarize(commits);
  const lines = [`# ${game ? `${game} — ` : ''}${title}`, ''];
  if (s.from) lines.push(`_${s.from}${s.to && s.to !== s.from ? ` to ${s.to}` : ''} · ${s.total} changes${s.authors.length ? ` · by ${s.authors.join(', ')}` : ''}_`, '');
  lines.push('> TODO: one or two sentences on what this update means for players.', '');
  for (const cat of orderedCategories(s.byCategory)) {
    lines.push(`## ${cat.title}`, '');
    for (const item of cat.items) lines.push(`- ${item.text}`);
    lines.push('');
  }
  lines.push('## What is next', '', '- TODO: next milestone', '- TODO: how players can follow or wishlist', '');
  return lines.join('\n');
}

function renderBbcode(commits, { title = 'Development update', game = '' } = {}) {
  const s = summarize(commits);
  const lines = [`[h1]${game ? `${game} — ` : ''}${title}[/h1]`, ''];
  lines.push('[i]TODO: one or two sentences on what this update means for players.[/i]', '');
  for (const cat of orderedCategories(s.byCategory)) {
    lines.push(`[h2]${cat.title}[/h2]`, '[list]');
    for (const item of cat.items) lines.push(`[*]${item.text}`);
    lines.push('[/list]', '');
  }
  lines.push('[h2]What is next[/h2]', '[list]', '[*]TODO: next milestone', '[*]TODO: wishlist / follow call to action', '[/list]', '');
  return lines.join('\n');
}

function renderText(commits, opts = {}) {
  return renderMarkdown(commits, opts).replace(/^#{1,2} /gm, '').replace(/^> /gm, '');
}

const RENDERERS = { markdown: renderMarkdown, md: renderMarkdown, bbcode: renderBbcode, steam: renderBbcode, text: renderText };

module.exports = { CATEGORIES, categorize, parseLog, readGitLog, summarize, renderMarkdown, renderBbcode, renderText, RENDERERS };
