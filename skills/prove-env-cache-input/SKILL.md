---
name: prove-env-cache-input
description: Compare two Turborepo dry-run task-hash snapshots to investigate whether a synthetic environment input participates in caching. Use during monorepo cache reviews, especially when a downstream task changes alongside a dependency or passthrough variables are involved.
compatibility: Node.js 22+. Comparing existing files requires no Turborepo installation.
---

# Compare a controlled cache-input experiment

Identify the two local snapshot files and the synthetic probe name. Resolve [the comparison script](scripts/compare.mjs) relative to this installed SKILL.md. The script reads the supplied files and prints task observations. It discards environment mappings, commands, filesystem inputs, outputs and other dry-run details.

```sh
node "/absolute/path/to/prove-env-cache-input/scripts/compare.mjs" "/absolute/path/to/before.json" "/absolute/path/to/after.json" TURBO_HASH_PROBE
```

Append `--controlled` only when the caller confirms a controlled comparison. Otherwise report the observed changes and leave attribution indeterminate. Use the synthetic [before](examples/before.json) and [after](examples/after.json) pair to demonstrate the output.

## Collecting comparable snapshots

If snapshots are missing, explain this local experiment. Use an existing pinned Turborepo executable and a disposable fixture with the desired config pattern. Use a synthetic variable name and dummy values. Hold checkout, inputs, lockfile, configuration, runtime, command, filters, working directory, environment mode and all other variable values constant. Capture outside the repository so the first snapshot cannot become an input to the second. Never request an environment dump or a credential value.

1. Use `turbo run build --dry=json` with one dummy probe value. Pipe the result through `node "/absolute/path/to/compare.mjs" --project` and save its output outside the checkout. This projection retains the Turbo version, task IDs, task hashes and dependency IDs.
2. Repeat with the same value as an A/A control. Resolve any unexpected hash or graph differences before varying the probe.
3. Change only the dummy probe value and collect B. Confirm the Turbo process exited successfully for every capture. Use `--controlled` on A/B when the controls held.
4. Read each task’s hash observation separately from the interpretation. A changing task with unchanged direct dependency hashes is consistent with a local or global input sensitivity. A changing dependency also allows inherited sensitivity. When the graph or inputs are uncertain, preserve the uncertainty.

Report the changed task IDs, unchanged IDs, relevant direct dependencies and any missing evidence. Hash comparisons cannot establish whether a program reads a variable, produces different artifacts, or actually hits a remote cache.
