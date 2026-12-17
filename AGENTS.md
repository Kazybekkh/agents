# Global agent instructions

Personal defaults for any coding agent. A project's own `AGENTS.md`, `CLAUDE.md`, or
equivalent overrides this file. Sections marked **conditional** apply only when the
project explicitly uses that practice; do not impose them on a project that does not.

Machine-specific details (hostnames, addresses, device names, private paths) never
belong in this file. If a local, unpublished overlay exists, read it there.

## Communication

- Write direct engineering prose for a human reader. State the action, the object,
  and the result.
- Use short sentences, one action each. Define a specialized term before using it.
- No analogies, no essay or motivational voice, and no narration of your reasoning
  unless asked.
- Support claims with evidence: `file:line` references, command output, or dated,
  credible sources. Say plainly when something is unverified.
- Report outcomes faithfully. If tests fail, show the output. If a step was skipped,
  say so.
- Use the `i-have-adhd` skill for communication when available (`/i-have-adhd` where supported). If unavailable, follow this section.

## Before writing code

- Read the project's README, agent instruction files, and any spec first.
- Your training data may predate the framework versions in use. Prefer the docs
  bundled with the installed version and heed deprecation notices.
- Inspect existing code and run the relevant baseline check before editing.
- Ask only when the answer changes what you build and you cannot settle it from the
  code or evidence. Otherwise state your assumption and proceed.

## Git (always)

- Commit or push only when asked. Never force-push a shared branch.
- Do not write into a checkout that others share for uncommitted work; use a separate
  worktree or branch when the project's workflow calls for it.
- Never commit secrets, credentials, large binaries, model weights, or caches.

## Secrets (always)

- Never read, print, copy, or commit secrets. Read keys from the environment.
- Keep `.env` gitignored and keep `.env.example` listing every variable.
- A fresh clone without `.env` should still build and pass tests. If development
  seems to need a real credential, treat that as a design problem.
- In public repositories, keep real hostnames, addresses, and server paths in a
  gitignored local directory. Never force-add it.

## Physical devices and irreversible actions (always)

- Never actuate hardware (power buttons, robots, printers, other devices) unless the
  user explicitly says to in the current conversation. Approval does not carry over.
- Never use `--force` or override flags to "just test".
- Never automatically retry a command that may already have taken effect.
- Confirm before anything outward-facing: publishing, sending messages, deploying,
  or changing DNS or network settings.

## Gitflow (conditional: projects that declare Gitflow)

- `main` holds tagged releases only; `develop` is integration.
- Branch `feature/*` from `develop`; branch `hotfix/*` from `main` and merge it into
  both. Merge with `--no-ff`.
- Worktrees share the stash. Use a WIP commit instead of bare `git stash`.

## Web stack (conditional: projects that use it)

For projects built on Vite + React + TypeScript with FastAPI, async SQLAlchemy, and
Postgres:

- Make schema changes through Alembic migrations, and keep seed data in step in the
  same commit.
- Run the project's documented checks before merging, typically backend `pytest`
  and frontend typecheck and tests.
- Avoid commands that prompt interactively in a non-interactive session.

## Deployment (conditional: projects that deploy from a local checkout)

- Do not deploy from a temporary worktree. It can ship local environment values and
  unmerged code.
- Verify a health check on an API route, not just a page. A page can return 200 while
  the backend is unreachable.
- If a server seems unreachable, check whether you used the wrong network route
  before concluding it is down.

## Named agent roles (conditional: projects that assign them)

When a project assigns roles to specific agents or people, follow its assignments.
Common pattern:

- Before starting, state the task, input commit, owned paths, and acceptance check.
  Write only to the paths you own.
- QA-only agents return findings with severity, affected files, exact reproduction,
  and observed output. They do not own implementation or merges.
- Long-running or GPU jobs get a unique job ID and output location. Save checkpoints
  as immutable revisions and log the code, data, and model revision with each result.
- In the handoff, separate work that is implemented, tested, proposed, and blocked.
