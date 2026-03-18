---
description: Review Apex code for governor limit violations, bulkification issues, missing sharing keywords, and Salesforce best practices. Reports blockers, highs, and warnings.
---

# /sf-review — Salesforce Code Reviewer

Invokes the `sf-reviewer` agent to scan your Apex for issues.

## What It Checks

- **Governor Limits** — SOQL/DML in loops, missing bulkification
- **Sharing Model** — missing `with sharing`, undocumented `without sharing`
- **Code Quality** — deep nesting, long methods, null pointer risks
- **Best Practices** — trigger logic in trigger files, `@future` misuse

## Usage

```
/sf-review                    ← reviews all recently modified files
/sf-review AccountService.cls ← reviews a specific class
```

## Severity Levels

| Level | Meaning | Blocks Deploy? |
|-------|---------|----------------|
| BLOCKER | Governor limit violation, data loss risk | Yes |
| HIGH | Security or stability risk | Warn + approval |
| MEDIUM | Code quality issue | No |
| LOW | Style / minor improvement | No |
