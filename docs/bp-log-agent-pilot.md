# BP Log agent pilot

This pilot runs only when the repository owner manually starts it from `main`.
It reads one open issue, produces an analysis and a candidate patch, runs the
existing checks on a separate runner without model or store secrets, and reviews
the candidate on another runner without applying it. The patch is an artifact,
not a commit or a PR. Review its diff and the CI result before applying it.

## First run

1. Before enabling agent writes in a later phase, verify that your GitHub rules
   actually target `main`, require a pull request and the **TypeScript and ESLint**
   check, and don't give a bot bypass rights.
2. After this workflow reaches `main`, create the `bp-log-agent-pilot`
   GitHub Actions environment, restrict deployments to `main`, and add a
   dedicated OpenAI API key there as `OPENAI_API_KEY`. No store secrets are
   needed. Codex API runs may incur usage charges.
3. Choose an open, small issue that contains no real blood pressure records,
   credentials or sensitive material. In **Actions → BP Log agent pilot**,
   choose `main` and enter the issue number. Inspect the workflow run and
   its `pilot-analysis`, `pilot-patch` and `pilot-review` artifacts.
4. If you accept the patch, use its `base-sha.txt` to review it against the
   correct baseline, apply it to a work branch, and follow your normal PR
   and release-branch process. Nothing merges automatically.

## Release boundary

Keep the existing Conventional Commits and `release/x.x.x` flow. Work branches
join the release branch. The future store workflow should build the exact
commit from a successful release-branch PR merge into `main` (a closed, merged
PR with a `release/x.x.x` head), not feature merges, arbitrary pushes to `main`
or tag creation. It should upload to TestFlight and Google Play's internal
track only, using a separate environment and unique store build numbers.

This PR does not change release scripts, versions, Expo configuration, GitHub
rules, signing or submissions. Public rollout stays manual.
