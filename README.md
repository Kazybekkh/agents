# agents

Reusable, public-safe instructions for AI coding agents, in the open
[AGENTS.md](https://agents.md/) format.

- `AGENTS.md` — global defaults. Project-level instruction files override it.
  Sections marked *conditional* apply only to projects that use that practice.

## Use on a device

- **Codex:** link the global file: `ln -s ~/agents/AGENTS.md ~/.codex/AGENTS.md`
- **Claude Code:** add `@~/agents/AGENTS.md` to `~/.claude/CLAUDE.md`, then put any
  Claude-specific rules below that line.

## Rules for this repository

This file is meant to be public. Do not add hostnames, IP addresses, private paths,
people's names, or secrets. Keep machine-specific notes in a local, gitignored file.
