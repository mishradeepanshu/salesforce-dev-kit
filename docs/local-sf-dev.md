# Local Salesforce Developer Agent

A fully offline AI developer that runs on your machine using a local LLM (Ollama).
No internet required after setup. No API keys. No cloud services.

---

## What It Does

You give it a requirement. It behaves like a senior Salesforce developer:

1. Scans your SFDX project structure
2. Creates a detailed implementation plan
3. Waits for your approval
4. Writes test class first (TDD)
5. Writes implementation code
6. Creates all required `-meta.xml` files
7. Tells you exactly how to deploy and run tests
8. Sends a desktop notification when done

---

## One-Time Setup

### 1. Install Ollama
Download and install from: https://ollama.com/download (Windows version)

### 2. Pull the AI Model
Open a terminal and run:
```bash
ollama pull qwen2.5-coder:14b
```
This downloads ~9GB. Do it once, then it lives on your machine forever.

### 3. Start Ollama
```bash
ollama serve
```
Keep this running in the background whenever you use the agent.

---

## Daily Usage

### Open your Salesforce project
```bash
cd C:\Users\DELL\OneDrive\Documents\The_RCMP_Foundation_New
```

### Run the agent
```bash
node "%USERPROFILE%\.claude\local-sf-dev.js"
```

### Type your requirement
```
You: Build an Apex trigger on Opportunity that creates a follow-up Task
     when Stage changes to Closed Won. Use trigger handler pattern.
```

### Review the plan, then approve
```
Your decision: yes
```

### Wait for completion notification
The agent writes all files, then sends a Windows desktop notification.

---

## Commands Inside the Agent

| Command | What it does |
|---------|-------------|
| `exit` | Quit the agent (session is saved) |
| `new` | Clear conversation history and start fresh |
| `sessions` | List all saved sessions |

---

## Options / Flags

```bash
# Use a different model
node "%USERPROFILE%\.claude\local-sf-dev.js" --model qwen2.5-coder:7b

# Name your session (saved and resumable)
node "%USERPROFILE%\.claude\local-sf-dev.js" --session rcmp-foundation

# Both together
node "%USERPROFILE%\.claude\local-sf-dev.js" --model qwen2.5-coder:14b --session sprint-3
```

---

## Model Recommendations

| Model | RAM Needed | Speed | Quality | When to Use |
|-------|-----------|-------|---------|-------------|
| `qwen2.5-coder:7b` | 8 GB | Fast | Good | Low-end machine, quick tasks |
| `qwen2.5-coder:14b` | 16 GB | Medium | **Best balance** | **Recommended default** |
| `qwen2.5-coder:32b` | 32 GB | Slow | Excellent | High-end machine, complex tasks |
| `codellama:13b` | 16 GB | Medium | Good | Alternative option |

To see what models you have installed:
```bash
ollama list
```

---

## What the Agent Knows

The agent has deep Salesforce expertise baked into its system prompt:

### Apex
- Classes, Triggers, Batch, Queueable, Schedulable, Future methods
- Platform Events, Change Data Capture
- Trigger Handler pattern (one trigger per object, logic in handler class)
- Service Layer pattern (Trigger → Handler → Service → Selector)

### LWC
- `@api`, `@track`, `@wire` decorators
- Wire adapters and imperative Apex calls
- Custom events and event communication
- Modern `lwc:if` / `lwc:elseif` / `lwc:else` (not deprecated `if:true`)

### Governor Limits (always enforced)
- Never puts SOQL inside loops
- Never puts DML inside loops
- Always designs for 200 records (bulk)
- Uses Queueable/Future for callouts from triggers

### Security (always enforced)
- `with sharing` on every Apex class by default
- FLS/CRUD checks before DML and SOQL
- Bind variables in dynamic SOQL (no injection)
- No hardcoded IDs

### Testing (TDD)
- Writes `@isTest` class before the implementation
- Minimum 75% coverage, targets 90%+
- Tests bulk scenarios (200 records)
- Tests null inputs and error paths
- Uses `Test.startTest()` / `Test.stopTest()`

### Metadata
- Creates `-meta.xml` files alongside every `.cls` and `.trigger`
- Correct API version from `sfdx-project.json`
- Proper XML structure for all metadata types

---

## How Sessions Work

Every conversation is saved to:
```
C:\Users\DELL\.claude\local-sf-dev\sessions\
```

Sessions let the agent remember what it built in previous conversations.

```bash
# Start a named session
node "%USERPROFILE%\.claude\local-sf-dev.js" --session sprint-4

# Resume same session next time (agent remembers context)
node "%USERPROFILE%\.claude\local-sf-dev.js" --session sprint-4
```

---

## Example Requirements

```
Build an Apex trigger on Account that creates a Task "Annual Review"
every time an Account is created. Use trigger handler pattern.

Create a LWC component that shows related Contacts in a data table
on the Account record page with columns: Name, Email, Phone, Title.

Add a batch job that runs every night and updates all Accounts where
LastActivityDate is more than 90 days ago — set Rating to Cold.

Build a REST API endpoint at /api/createCase that accepts JSON with
subject and description, creates a Case, and returns the Case Id.

Fix the bug in OpportunityService.cls where discounts over 100%
are not being rejected — add a validation that throws an exception.

Create a Queueable class that sends an HTTP callout to an external
system when a new Lead is created, passing Name and Email.
```

---

## Deployment After Agent Finishes

The agent writes files locally. You deploy when ready:

```bash
# Deploy all changes to your org
sf project deploy start --source-dir force-app

# Run Apex tests
sf apex run test --test-level RunLocalTests --result-format human --wait 20

# Run a specific test class
sf apex run test --class-names AccountTriggerHandlerTest --result-format human

# Check coverage
sf apex run test --test-level RunLocalTests --code-coverage --result-format human
```

---

## Troubleshooting

### "Ollama is not running"
```bash
ollama serve
```

### "Model not found"
```bash
ollama pull qwen2.5-coder:14b
ollama list   # verify it's there
```

### Agent is slow
Switch to a smaller model:
```bash
node "%USERPROFILE%\.claude\local-sf-dev.js" --model qwen2.5-coder:7b
```

### Agent writes wrong files / misses meta.xml
Add to your requirement: "also create the -meta.xml file for every Apex file"

### Want to start completely fresh
```bash
# Inside the agent, type:
new

# Or delete a session file:
del "%USERPROFILE%\.claude\local-sf-dev\sessions\default.json"
```

---

## File Locations

| File | Location |
|------|----------|
| Agent script | `C:\Users\DELL\.claude\local-sf-dev.js` |
| Source script | `scripts\local-sf-dev.js` |
| Sessions | `C:\Users\DELL\.claude\local-sf-dev\sessions\` |
| Ollama models | `C:\Users\DELL\.ollama\models\` |

---

## Difference: Local Agent vs /sf Command

| | `local-sf-dev.js` | `/sf` command |
|--|-------------------|---------------|
| Needs internet | ❌ No | ✅ Yes (Anthropic API) |
| AI model | Local Ollama LLM | Claude (Anthropic) |
| Quality | Good (depends on model) | Excellent |
| Cost | Free after setup | API usage cost |
| Speed | Depends on hardware | Fast |
| Auto-deploy | ❌ No (you deploy manually) | ✅ Yes |
| Code review | ❌ Not built-in | ✅ Auto via sf-reviewer |
| Security scan | ❌ Not built-in | ✅ Auto via sf-security |
| Works offline | ✅ Yes | ❌ No |

**Use `local-sf-dev.js` when:** you want to work offline, or during exploratory development.
**Use `/sf` when:** you want the full automated pipeline with deploy, review, and security scan.
