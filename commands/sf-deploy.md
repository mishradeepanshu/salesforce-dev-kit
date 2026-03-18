---
description: Deploy Salesforce metadata to your org with safety gates — dry-run check, deploy, run all tests, verify coverage, and report results.
---

# /sf-deploy — Smart Salesforce Deployer

Invokes the `sf-deployer` agent for a safe, verified deployment.

## What It Does

1. **Detects target org** — uses default or asks you
2. **Dry-run** — validates metadata before touching the org
3. **Deploys** — pushes all source to the org
4. **Runs tests** — `RunLocalTests` after every deploy
5. **Checks coverage** — fails if below 75%
6. **Reports** — pass/fail counts, coverage %, any errors

## Usage

```
/sf-deploy                    ← deploy everything in force-app/
/sf-deploy --org staging      ← deploy to a specific org alias
```

## Safety Rules

- Never deploys if dry-run fails
- Never deploys if coverage < 75%
- Always runs tests — even to sandbox
- Asks for explicit confirmation before production deploy
