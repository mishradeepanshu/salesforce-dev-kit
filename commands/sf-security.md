---
description: Scan Salesforce Apex for security vulnerabilities — SOQL injection, FLS/CRUD enforcement, sharing violations, hardcoded IDs, and sensitive data exposure.
---

# /sf-security — Salesforce Security Scanner

Invokes the `sf-security` agent for a dedicated security audit.

## What It Scans

- **SOQL Injection** — dynamic SOQL with unvalidated input
- **FLS/CRUD** — DML/SOQL without permission checks
- **Sharing Model** — classes bypassing record-level security
- **Hardcoded IDs** — org-specific IDs that break on deploy
- **Sensitive Data** — credentials, tokens, PII in debug logs
- **Guest User Risks** — exposed data to unauthenticated users

## Usage

```
/sf-security                    ← scans all Apex in force-app/
/sf-security AccountService.cls ← scans a specific class
```

## Severity

| Level | Action |
|-------|--------|
| CRITICAL | Must fix — pipeline blocked |
| HIGH | Strongly recommended — user approval to skip |
| MEDIUM | Best practice — non-blocking |
