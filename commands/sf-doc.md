---
description: Generate Salesforce documentation — ApexDoc comments on public methods, a SUMMARY.md of all classes and LWC components, and a CHANGELOG.md entry for recent changes.
---

# /sf-doc — Salesforce Documentation Generator

Invokes the `sf-doc` agent to document your codebase.

## What It Generates

1. **ApexDoc comments** — adds `@description`, `@param`, `@return`, `@throws` to public methods missing them
2. **Class headers** — adds class-level ApexDoc to undocumented classes
3. **docs/SUMMARY.md** — living document of all classes, LWC components, and triggers
4. **CHANGELOG.md** — appends an entry for today's changes

## Usage

```
/sf-doc                        ← documents all recently modified files
/sf-doc AccountService.cls     ← document a specific class
/sf-doc --all                  ← document the entire force-app/ directory
```

## Rules

- Never changes logic — only adds/updates comments and doc files
- Never removes existing comments
- Only documents what the code actually does — no invented behavior
