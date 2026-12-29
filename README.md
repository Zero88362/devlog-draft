# devlog-draft

[![CI](https://github.com/Zero88362/devlog-draft/actions/workflows/ci.yml/badge.svg)](https://github.com/Zero88362/devlog-draft/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Node.js 20+](https://img.shields.io/badge/Node.js-20%2B-339933.svg)](https://nodejs.org/)

**Turn your git history into a devlog draft in one command.**

Indie devs know they should post devlogs and Steam news, but staring at a
blank page after a week of commits is where good intentions die.
`devlog-draft` reads your git log, groups changes into player-friendly
sections (features, gameplay & balance, art & audio, fixes, performance),
and writes a draft with TODO placeholders for the parts only you can write.

- **Zero dependencies**, Node.js 20+, runs locally, no network.
- **Steam-ready**: `--format bbcode` outputs Steam news BBCode.
- **Works with your commits**: conventional prefixes (`feat:`, `fix:`,
  `art:`, `balance:`, `perf:`...) are grouped automatically; anything else
  lands in "Other changes" for you to sort.

## Quick start

Until the first npm release, clone and run:

```bash
git clone https://github.com/Zero88362/devlog-draft.git
node devlog-draft/src/cli.js --help
```

In your game repository:

```bash
# Everything since the last release tag, as Markdown
devlog-draft --from v0.1.0 --game "My Game" --title "December update"

# Last two weeks, as Steam BBCode, saved to a file
devlog-draft --since "2 weeks ago" --format bbcode --output steam-news.txt
```

## Example output

```markdown
# Lunarift — December update

_2026-12-20 to 2026-12-21 · 2 changes · by Henry_

> TODO: one or two sentences on what this update means for players.

## New features

- Add grappling hook

## Fixes

- Boss AI

## What is next

- TODO: next milestone
- TODO: how players can follow or wishlist
```

## Options

| Option | Meaning |
| --- | --- |
| `--from <ref>` / `--to <ref>` | Commit range (default: last 50 commits to `HEAD`) |
| `--since <date>` / `--until <date>` | Date filter passed to `git log` |
| `--format markdown\|bbcode\|text` | Output format (`bbcode` = Steam news) |
| `--title <text>` / `--game <name>` | Post title / game name prefix |
| `--input <file>` | Read `git log` output from a file instead of running git |
| `--output <file>` | Write to a file instead of stdout |

## Commit prefixes

`feat` → New features · `gameplay`/`balance`/`level` → Gameplay & balance ·
`art`/`audio`/`vfx`/`anim` → Art & audio · `fix` → Fixes ·
`perf` → Performance · `docs` → Docs & community ·
`chore`/`refactor`/`build`/`ci` → Under the hood.

## Use in CI

```yaml
- uses: actions/checkout@v4
  with: { fetch-depth: 0 }
- uses: actions/setup-node@v4
  with: { node-version: 20 }
- run: node devlog-draft/src/cli.js --since "1 week ago" --output devlog.md
```

## License

MIT — see [LICENSE](LICENSE).
