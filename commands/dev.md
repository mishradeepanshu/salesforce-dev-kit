---
description: Hand a requirement to your AI developer. It will understand, plan, wait for your approval, implement with TDD, test, and notify you when done.
---

# /dev — AI Developer Command

This command activates the **ai-developer** agent — your personal AI developer who works under your supervision.

## The Workflow

```
You give requirement
       ↓
  AI understands it
  Explores codebase
  Restates what it understood
       ↓
  AI creates a detailed plan
  (files, steps, risks, tests)
       ↓
  ⏸️  WAITS FOR YOUR APPROVAL
       ↓
  You say "yes" / "proceed" / "go"
       ↓
  AI implements (TDD — tests first)
  Runs all tests
       ↓
  ✅ AI notifies you: what changed,
     tests passing, how to verify
```

## How to Use

```
/dev [your requirement]
```

### Examples

```
/dev add a login page with email and password, store session in localStorage

/dev build a REST endpoint POST /api/users that creates a user in the database

/dev refactor the payment module to use the strategy pattern

/dev fix the bug where users get logged out after 5 minutes instead of 30
```

## After You Get the Plan

The AI developer will present a full plan and **stop**. You respond with:

| Response | Effect |
|----------|--------|
| `yes` / `proceed` / `go` | Starts implementation |
| `modify: [change]` | Adjusts the plan |
| `skip phase 2` | Skips a phase |
| `no` / `cancel` | Aborts |
| Any question | AI answers, then re-presents plan |

## What the AI Developer Does

1. **Reads your requirement** and explores your codebase
2. **Restates what it understood** so you can catch misunderstandings early
3. **Creates a phased plan** with exact files, steps, and risks
4. **Waits for your go-ahead** — never touches code without approval
5. **Writes tests first** (TDD: RED → GREEN → REFACTOR)
6. **Runs the full test suite** after implementation
7. **Reports completion** with a summary of everything that changed

## Important Notes

- The AI developer will **never write code before you approve the plan**
- If requirements are unclear, it will ask 1-3 focused questions first
- It stays in scope — no surprise refactors or unrequested features
- If something unexpected comes up mid-implementation, it pauses and reports to you

## Related Commands

- `/plan` — just planning, no implementation
- `/tdd` — just TDD implementation (assumes you already know what to build)
- `/code-review` — review the completed implementation
- `/build-fix` — fix build errors if they occur
