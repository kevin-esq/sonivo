# Contributing to Sonivo

## Before making a change

1. Read [`AGENTS.md`](AGENTS.md) and [`docs/00-context/INDEX.md`](docs/00-context/INDEX.md).
2. Check [`docs/00-context/CONTEXT.md`](docs/00-context/CONTEXT.md) and accepted decisions in [`docs/03-architecture/DECISIONS.md`](docs/03-architecture/DECISIONS.md).
3. Read the active ticket and its phase specification in [`.scratch/NOW.md`](.scratch/NOW.md). A backlog ticket or proposal is not implementation approval.
4. Keep changes within the approved scope. Do not change product behavior, providers, database state, or deployment settings without explicit authorization.

## Documentation and language

- Write engineering documentation, comments, tests, logs, branch names, and commit messages in English.
- Keep product UI copy in the existing `es`, `en`, and `pt` locale files. Do not translate locale data, fixtures, or user-generated content.
- Mark uncertain statements as assumptions or open questions. Only accepted ADRs bind architecture decisions.
- Use the source-of-truth hierarchy and status labels in [`docs/00-context/INDEX.md`](docs/00-context/INDEX.md).

## Code and tests

- Preserve Group-scoped server authorization, antiforgery, and RLS. Never trust a client-supplied Group ID as authorization.
- Follow nearby code and the relevant test procedure in [`docs/03-architecture/TESTING.md`](docs/03-architecture/TESTING.md).
- Report the exact commands and results. Do not claim checks passed if they did not run.
- For documentation-only changes, run `git diff --check` and verify changed relative links.

## Git and review

- Branch from `develop` using the naming rules in `AGENTS.md`.
- Use Conventional Commits and the repository [pull request template](.github/pull_request_template.md).
- Stage only approved paths. Never include secrets, generated output, or unrelated work.
- Commit, push, open a PR, or merge only when the current owner authorization explicitly permits that action. See the Git authority and checkpoint rules in `AGENTS.md`.

## Useful entry points

- [Project context and knowledge index](docs/00-context/INDEX.md)
- [Architecture and delivery proposals](docs/04-delivery/README.md)
- [Testing strategy](docs/03-architecture/TESTING.md)
- [Security model](docs/03-architecture/SECURITY.md)
