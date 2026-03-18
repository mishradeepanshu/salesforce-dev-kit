# Salesforce Dev Kit

Everything built for Salesforce AI-assisted development. All in one place.

---

## New Machine? Start Here

### Step 1 — Copy this folder to the new machine
Send the entire `salesforce-dev-kit/` folder (zip it, USB, Google Drive, whatever).

### Step 2 — Install Claude Code (if not already installed)
Download from: https://claude.ai/download

### Step 3 — Run the installer
Open a terminal inside the `salesforce-dev-kit/` folder and run:
```bash
node install.js
```

That's it. Everything is configured. Open any Salesforce project and use `/sf`.

### Step 4 — Offline mode only (optional)
If you also want the offline agent (no internet required):
```bash
# Install Ollama from: https://ollama.com/download
ollama pull qwen2.5-coder:14b
ollama serve
node "%USERPROFILE%\.claude\local-sf-dev.js"
```

---

## Folder Structure

```
salesforce-dev-kit/
├── agents/               ← AI agents (the workers)
│   ├── ai-developer.md       Plan + TDD implement
│   ├── sf-orchestrator.md    THE BRAIN — controls all agents
│   ├── sf-reviewer.md        Code review (governor limits, quality)
│   ├── sf-security.md        Security scan (FLS, SOQL injection)
│   ├── sf-deployer.md        Deploy + run tests
│   ├── sf-debug.md           Debug log analyzer
│   └── sf-doc.md             Documentation generator
│
├── commands/             ← Slash commands (what you type)
│   ├── sf.md                 /sf  — MASTER COMMAND (full pipeline)
│   ├── dev.md                /dev — Plan + implement only
│   ├── sf-review.md          /sf-review
│   ├── sf-security.md        /sf-security
│   ├── sf-deploy.md          /sf-deploy
│   ├── sf-debug.md           /sf-debug
│   └── sf-doc.md             /sf-doc
│
├── rules/                ← Always-on Salesforce standards
│   ├── governor-limits.md    No SOQL/DML in loops, bulkify everything
│   ├── coding-standards.md   Naming, trigger handler pattern, service layer
│   ├── security.md           FLS/CRUD, with sharing, no hardcoded IDs
│   └── testing.md            TDD, 90% coverage, bulk tests
│
├── scripts/              ← Runnable scripts
│   ├── local-sf-dev.js       Fully offline Salesforce agent (uses Ollama)
│   └── dev-complete-notify.js Desktop notification when work is done
│
└── docs/
    └── local-sf-dev.md       Full guide for the offline agent
```

---

## Quick Reference

### Online Mode (uses Claude via internet)

| Command | What it does |
|---------|-------------|
| `/sf [requirement]` | **Full pipeline** — plan → approve → TDD → review → security → deploy → doc → notify |
| `/dev [requirement]` | Plan + implement only (no deploy) |
| `/sf-review` | Code review only |
| `/sf-security` | Security scan only |
| `/sf-deploy` | Deploy only |
| `/sf-debug` | Analyze a debug log |
| `/sf-doc` | Generate documentation only |

### Offline Mode (uses local Ollama LLM)

```bash
# Setup (one time)
ollama pull qwen2.5-coder:14b

# Run from inside any Salesforce project
node "%USERPROFILE%\.claude\local-sf-dev.js"
```

---

## The /sf Pipeline (Online)

```
/sf [requirement]
       ↓
  ai-developer  →  plan → YOUR APPROVAL → TDD implement
       ↓
  sf-reviewer   →  governor limits, bulkification        (auto)
       ↓
  sf-security   →  FLS/CRUD, SOQL injection, sharing     (auto)
       ↓
  sf-deployer   →  deploy → run tests → check coverage   (auto)
       ↓
  sf-doc        →  ApexDoc, SUMMARY.md, CHANGELOG.md     (auto)
       ↓
  🔔 desktop notification + full report
```

---

## Installation (Global — works in any project)

All files in `~/.claude/` are already installed globally.
If you need to reinstall:

```bash
# From the everything-claude-code-main folder
node scripts/install-sf-kit.js
```

Or manually copy:
```
agents/    → C:\Users\DELL\.claude\agents\
commands/  → C:\Users\DELL\.claude\commands\
rules/     → C:\Users\DELL\.claude\rules\salesforce\
scripts/local-sf-dev.js → C:\Users\DELL\.claude\local-sf-dev.js
```

---

## Online vs Offline

| | `/sf` (online) | `local-sf-dev.js` (offline) |
|--|----------------|------------------------------|
| Internet | ✅ Required | ❌ Not needed |
| AI model | Claude (Anthropic) | Local Ollama LLM |
| Auto-deploy | ✅ Yes | ❌ Manual |
| Code review | ✅ Auto | ❌ Not built-in |
| Security scan | ✅ Auto | ❌ Not built-in |
| Cost | API usage | Free after setup |
| Best for | Full pipeline | Offline / exploratory work |
