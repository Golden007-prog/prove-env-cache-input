# Prove Env Cache Input

Change one dummy variable between two Turborepo dry runs. See which task hashes move, which stay stable and where a changed dependency could account for the result. A portable Agent Skill and zero-dependency Node tool read local snapshots.

## Install for your coding agents

With Git and Node.js 22.20 or later, install this skill for your user account across projects.

```sh
npx --yes skills@1.10.1 add Golden007-prog/prove-env-cache-input --skill prove-env-cache-input -g -a codex claude-code antigravity gemini-cli cursor --copy
```

Use `$prove-env-cache-input` in Codex or `/prove-env-cache-input` in Claude Code and Antigravity CLI. You can also describe the task in a new session. Omit `-g` for a project-only install. Local user installs apply to that machine. [Browse the ten skills and setup guide](https://golden007-prog.github.io/one-fact-flip/toolbox/skills/).

```sh
git clone https://github.com/Golden007-prog/prove-env-cache-input.git
cd prove-env-cache-input
node skills/prove-env-cache-input/scripts/compare.mjs skills/prove-env-cache-input/examples/before.json skills/prove-env-cache-input/examples/after.json TURBO_HASH_PROBE --controlled
node --test
```

The supplied snapshots are synthetic. Here, `ui#build` changes with stable direct dependencies, `web#build` also changes and depends on that changing upstream task, and `docs#lint` stays stable. Swap in `after-graph-change.json` and the interpretation becomes indeterminate because the dependencies differ.

## Try a local A/A/B experiment

Use a test checkout and a synthetic variable name that matches the config rule under investigation. Freeze all other inputs. Put all snapshot files outside the repository. In a POSIX shell with an existing local Turbo binary, replace the two absolute paths with your actual install and scratch directories. Enable pipeline failure reporting in your shell and check the Turbo exit status.

```sh
runner=/absolute/path/to/prove-env-cache-input/scripts/compare.mjs
TURBO_HASH_PROBE=alpha ./node_modules/.bin/turbo run build --dry=json | node "$runner" --project > /tmp/probe-a.json
TURBO_HASH_PROBE=alpha ./node_modules/.bin/turbo run build --dry=json | node "$runner" --project > /tmp/probe-control.json
TURBO_HASH_PROBE=beta ./node_modules/.bin/turbo run build --dry=json | node "$runner" --project > /tmp/probe-b.json
node "$runner" /tmp/probe-a.json /tmp/probe-control.json TURBO_HASH_PROBE
node "$runner" /tmp/probe-a.json /tmp/probe-b.json TURBO_HASH_PROBE --controlled
```

Projection writes only the version and task identity/hash/dependency records. Files supplied directly can be full dry-run summaries or projections. The comparison report prints no environment values or task hashes. `--controlled` records a caller attestation. Incomplete graphs, changed versions or missing values limit attribution. The tool uses the snapshots you supply and makes no cache or network requests.

## Technical references

Turborepo documents the distinction between hashed inputs and passthrough environment variables, including framework inference. Its dry-run reference defines the task ID, hash and dependencies used in this comparison. [Environment variables](https://turborepo.dev/docs/crafting-your-repository/using-environment-variables) · [Dry-run JSON](https://turborepo.dev/docs/reference/run#--dry--dry-run)

Vercel maintains a general Turborepo skill for monorepo setup and task configuration. This project focuses on reproducing a particular environment-change experiment with local task-hash evidence. [Vercel Turborepo skill](https://www.skills.sh/vercel/turborepo/turborepo)

## Contribute

Add a pair of synthetic snapshots to `skills/prove-env-cache-input/examples/`, a short explanation of the controlled change and a test asserting the expected task observations. Use fabricated hashes and IDs. Run `node --test` using Node 22+. [Agent instructions](skills/prove-env-cache-input/SKILL.md) · [Evaluation prompts](evals/evals.json)
