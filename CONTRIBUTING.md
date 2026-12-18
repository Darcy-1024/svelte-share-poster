# Contributing

Thanks for your interest in improving `svelte-share-poster`!

## Workflow

We follow an **Issue → Branch → PR → CI → Merge** workflow:

1. **Issue** — Open an issue (use the Task / Enhancement template) describing the goal and acceptance criteria.
2. **Branch** — Create a branch from `main` using one of these prefixes:
   - `feat/...` for new features
   - `fix/...` for bug fixes
   - `docs/...` for documentation changes
   - `chore/...` for maintenance, tooling, or refactoring
3. **PR** — Open a pull request using the PR template. Write commits in [Conventional Commits](https://www.conventionalcommits.org/) style (for example `feat: add compact poster option` or `fix: handle clipboard fallback`), and reference the issue in the PR body with `Closes #<number>`.
4. **CI** — Wait for the CI workflow to pass (`check`, `test`, and `build`). Address any failures before requesting review.
5. **Merge** — Once approved and CI is green, squash merge the PR and delete the branch.

## Local Verification

Run these commands before opening a pull request:

```bash
npm run check
npm test
npm run build
```

With pnpm:

```bash
pnpm check
pnpm test
pnpm build
```

Requires Node.js `^22.12.0 || >=24.0.0`.
