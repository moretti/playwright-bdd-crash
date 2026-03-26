# playwright-bdd OOM crash reproduction

Reproduces an out-of-memory crash in `bddgen` when many BDD projects are configured.

## The problem

`bddgen` uses `Promise.all` to spawn worker threads for every `defineBddConfig()` project concurrently. With enough projects and feature files, all workers load and parse gherkin documents simultaneously, causing memory usage to spike beyond available RAM.

## Setup

- **300 feature files** (20 scenarios × 10 steps each = 60,000 total steps)
- **25 `defineBddProject` projects** → 24 concurrent worker threads + 1 main thread
- Memory hard-limited to 512MB via cgroup (`systemd-run --scope -p MemoryMax=512M -p MemorySwapMax=0`)

## Reproduce locally

```bash
npm install
node generate-features.mjs
systemd-run --scope -p MemoryMax=512M -p MemorySwapMax=0 npx bddgen
```

## Reproduce on CI

Push to GitHub and the workflow runs automatically, or trigger manually via Actions → "Reproduce OOM crash" → Run workflow.

## Expected result

Process gets OOM-killed (exit code 143 / SIGTERM) when the combined memory of all concurrent workers exceeds the limit.

## Fix

See [playwright-bdd#376](https://github.com/vitalets/playwright-bdd/pull/376) — adds a `--workers` option to cap concurrency.
