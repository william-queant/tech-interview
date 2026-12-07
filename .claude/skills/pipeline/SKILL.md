---
name: pipeline
description: Simulated CI/CD pull-request pipeline. Runs format, lint, typecheck and unit tests, then an independent code review by the code-reviewer agent, fixes blockers, and commits.
argument-hint: [--no-commit] [commit message hint]
disable-model-invocation: true
---

# Pipeline

Arguments: `$ARGUMENTS`. If they contain `--no-commit`, skip stage 4.

Print a one-line status as each stage starts and ends (for example `▶ Stage 1/4: checks`,
then `✔ checks green`), so the run reads like a CI log.

## Stage 1/4: checks (CI)

Run `bun run check` (Prettier check, ESLint, typecheck, Vitest).

- On failure: run `bun run format` if only formatting failed. Otherwise fix the root cause
  (never skip, weaken or delete tests), and re-run. After 2 failed fix attempts, stop and
  report the failures. Do not continue to review.

## Stage 2/4: code review (PR)

Launch the `code-reviewer` agent (Agent tool, `subagent_type: "code-reviewer"`) with:
"Review all uncommitted changes in this repo." Wait for its report.

## Stage 3/4: address review

- **Blockers**: fix each one, then re-run `bun run check`.
- **Should fix** and **Nits**: do not apply them. List them for the user, who decides.
- Show the user the reviewer's verdict and the list of what you fixed, in a few lines.

## Stage 4/4: commit

1. `git status --short`. Stage only the files that belong to this change (`git add <paths>`),
   never secrets or `.env` files.
2. Commit with a Conventional Commit message (`feat(api): …`, `fix(web): …`, `test: …`).
   Use the hint from the arguments if one was given. Add a short body that explains the why.
3. The git pre-commit hook re-runs lint-staged, typecheck and tests. If it fails, fix the
   problem and create a new commit attempt. Never use `--no-verify`.
4. Never push.

## Final report

```
Pipeline: ✅ passed | ❌ failed at <stage>
Checks:   format ✔ lint ✔ typecheck ✔ tests ✔ (N passed)
Review:   <verdict>, <n> blockers fixed, <n> suggestions left for you
Commit:   <hash> <subject>   (or: skipped)
```
