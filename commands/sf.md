---
description: Master Salesforce pipeline. Give a requirement — it plans, gets your approval, implements with TDD, reviews code, scans security, deploys, documents, and notifies you. One command. Full pipeline.
---

# /sf — Master Salesforce Pipeline

## ⚡ INVOKE IMMEDIATELY

When this command is triggered, **immediately delegate the user's full requirement to the `sf-orchestrator` agent** using the Agent tool. Do not run any stages yourself. Pass the complete requirement as the prompt to `sf-orchestrator` and let it drive the entire pipeline.

```
Agent tool → subagent_type: "sf-orchestrator" → prompt: [user's full requirement]
```

Do not summarize, do not plan yourself, do not write any code yourself. The `sf-orchestrator` agent owns the entire pipeline from start to finish.

---

This is your single command for everything. Give it a requirement. It handles the rest.

## The Pipeline

```
You: /sf [requirement]
          │
          ▼
    📋 PLAN — explores your codebase, creates implementation plan
          │
    ⏸️  YOU APPROVE (only time you need to act)
          │
          ▼
    🔨 IMPLEMENT — writes tests first (TDD), then code
          │
          ▼
    🔍 CODE REVIEW — governor limits, bulkification, quality (auto)
          │
          ▼
    🔒 SECURITY SCAN — FLS/CRUD, sharing, SOQL injection (auto)
          │
          ▼
    🚀 DEPLOY — deploys to org, runs all tests, checks coverage (auto)
          │
          ▼
    📝 DOCUMENT — ApexDoc comments, SUMMARY.md, CHANGELOG.md (auto)
          │
          ▼
    🔔 NOTIFY — desktop notification + full pipeline report
```

## Usage

```
/sf [your requirement]
```

## Examples

```
/sf Build an Apex trigger on Opportunity that creates a follow-up Task
   when Stage changes to Closed Won. Use trigger handler pattern.

/sf Create a LWC component that shows a data table of related Contacts
   on the Account record page with Name, Email, and Phone columns.

/sf Add a batch job that runs nightly and sets Accounts with no
   Activity in 90 days to Cold rating. Include scheduler class.

/sf Fix the bug in OpportunityService where applying a discount
   over 100% doesn't throw a validation error.

/sf Create a REST API endpoint that accepts Account JSON and creates
   the record, returning the new Id. Include proper error handling.
```

## What You Need to Do

1. Type `/sf [requirement]`
2. Wait for the plan
3. Say **`yes`** to approve (or `modify:` to change something)
4. Wait for the notification — you're done

## Gate Responses

When the pipeline pauses for your input:

| Your response | Effect |
|---------------|--------|
| `yes` / `go` / `proceed` | Move to next stage |
| `modify: [change]` | Adjust and re-present |
| `fix it` | Auto-fix the issues found |
| `skip` | Skip current stage (not recommended for security) |
| `abort` | Cancel everything |
| `resume` | Resume a paused pipeline |

## Individual Commands

If you want to run just one stage:
- `/sf-review` — code review only
- `/sf-security` — security scan only
- `/sf-deploy` — deploy only
- `/sf-debug` — analyze a debug log
- `/sf-doc` — generate documentation only
- `/dev` — plan + implement only (no deploy)

## Related Agents

This command invokes the `sf-orchestrator` agent which coordinates:
`ai-developer` → `sf-reviewer` → `sf-security` → `sf-deployer` → `sf-doc`
