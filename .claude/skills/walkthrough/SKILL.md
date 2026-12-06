---
name: walkthrough
description: Prepare talking points to explain the current changes to an interviewer or reviewer. Covers what changed, why, trade-offs, and what you would do with more time.
argument-hint: [scope, e.g. "last commit" or a path]
disable-model-invocation: true
---

# Walkthrough of the current work

Scope: `$ARGUMENTS`. If it is empty, use the uncommitted changes plus the commits since
the first commit (`git log --oneline`, `git diff HEAD`, `git status`).

Read the changes, then reply with talking points the user can say out loud. Use short
bullets and plain words, and no more than about 15 bullets in total:

1. **What I built**: one or two sentences, user-visible behavior first.
2. **How it flows**: the request path in one line, for example
   `UI form → useCreateX → POST /api/x → Zod validation → repository → SQLite`.
3. **Key decisions and trade-offs**: 3 to 5 bullets ("I chose X over Y because …").
4. **How it's tested**: what is covered, and what is not yet covered.
5. **With more time**: 3 bullets, such as pagination, auth, optimistic updates, e2e tests,
   or error monitoring. Pick the ones relevant to this change.
6. **Likely interviewer questions**: 3 questions with a one-line answer each.

Do not modify any files.
