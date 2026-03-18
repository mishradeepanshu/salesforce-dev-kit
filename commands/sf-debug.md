---
description: Analyze a Salesforce Apex debug log. Find exceptions, slow SOQL queries, governor limit usage, DML operations, and CPU hogs. Tells you exactly what went wrong and where.
---

# /sf-debug — Debug Log Analyzer

Invokes the `sf-debug` agent to read and interpret Apex debug logs.

## What It Finds

- **Exceptions** — type, message, class, line number, stack trace
- **Governor Limits** — how close you are to each limit (SOQL, DML, CPU, Heap)
- **Slow Queries** — SOQL taking > 500ms with query text and row count
- **SOQL in Loops** — same query repeated multiple times
- **CPU Hogs** — methods taking > 1000ms
- **DML Operations** — what was inserted/updated/deleted and how many rows

## Usage

```
/sf-debug                        ← fetches and analyzes the latest log
/sf-debug path/to/logfile.log    ← analyze a specific log file
/sf-debug --tail                 ← stream live logs
```

## Getting a Log

If you don't have a log file yet:
```bash
sf apex tail log --target-org myOrg
sf apex get log --number 5 --target-org myOrg
```
