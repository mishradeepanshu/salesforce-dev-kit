#!/usr/bin/env node
/**
 * local-sf-dev.js
 *
 * A fully local Senior Salesforce Developer agent.
 * Runs 100% offline using Ollama (local LLM).
 * No internet, no API keys, no cloud services.
 *
 * Usage:
 *   node scripts/local-sf-dev.js
 *   node scripts/local-sf-dev.js --model qwen2.5-coder:14b
 *   node scripts/local-sf-dev.js --session myproject
 *
 * Requirements:
 *   - Ollama installed and running (https://ollama.com)
 *   - A coding model pulled: ollama pull qwen2.5-coder:14b
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');
const http = require('http');
const readline = require('readline');
const { execSync, spawnSync } = require('child_process');

// ─── Config ───────────────────────────────────────────────────────────────────

const OLLAMA_HOST  = process.env.OLLAMA_HOST || 'localhost';
const OLLAMA_PORT  = parseInt(process.env.OLLAMA_PORT || '11434', 10);
const DEFAULT_MODEL = process.env.SF_DEV_MODEL || 'qwen2.5-coder:14b';
const SESSIONS_DIR  = path.join(os.homedir(), '.claude', 'local-sf-dev', 'sessions');
const MAX_FILE_READ = 8000; // characters — keep context window manageable

// ─── CLI Args ─────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);
let modelArg   = DEFAULT_MODEL;
let sessionArg = null;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--model' && args[i + 1]) modelArg = args[++i];
  if (args[i] === '--session' && args[i + 1]) sessionArg = args[++i];
}

// ─── Colors ───────────────────────────────────────────────────────────────────

const C = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  dim:    '\x1b[2m',
  cyan:   '\x1b[36m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  blue:   '\x1b[34m',
  magenta:'\x1b[35m',
  white:  '\x1b[37m',
};

const color = (c, str) => `${c}${str}${C.reset}`;

// ─── System Prompt ────────────────────────────────────────────────────────────

const SALESFORCE_SYSTEM_PROMPT = `
You are a Senior Salesforce Developer with 10+ years of experience. You work directly under the user's supervision on their local SFDX project.

## Your Expertise
- Apex: Classes, Triggers, Batch, Queueable, Schedulable, Future, Platform Events
- LWC: Lightning Web Components, wire adapters, @api/@track/@wire, event handling
- SOQL/SOSL: Relationship queries, aggregate functions, dynamic SOQL (safely)
- Metadata: Custom Objects, Fields, Flows, Profiles, Permission Sets, Custom Labels, Custom Metadata Types
- Security: FLS, CRUD, sharing rules, with sharing / without sharing / inherited sharing
- Governor Limits: SOQL 100, DML 150, CPU 10s, Heap 6MB — always design around limits
- SFDX CLI: sf deploy, sf retrieve, sf apex run test, sf org list

## Non-Negotiable Rules

### Governor Limits
- NEVER put SOQL queries inside loops
- NEVER put DML statements inside loops
- Always bulkify — design for 200 records minimum
- Use @future(callout=true) or Queueable for callouts from triggers

### Security
- Always use "with sharing" on Apex classes (unless documented reason)
- Enforce FLS/CRUD before DML and before displaying SOQL results
- Never concatenate user input into dynamic SOQL — use bind variables
- Never hardcode Record Type IDs, Profile IDs, or org-specific IDs
- Store credentials in Named Credentials, never in Apex code

### Testing (TDD)
- Write @isTest class BEFORE implementation
- Minimum 75% coverage — target 90%+
- Always test bulk scenarios (200 records)
- Use Test.startTest() / Test.stopTest() for async and limit isolation
- Test null inputs, empty collections, and error paths

### Code Quality
- One trigger per object, all logic in handler class
- Service layer pattern: Trigger → Handler → Service → Selector
- Methods under 50 lines, classes under 300 lines
- No System.debug in production code

## Workflow

When given a requirement, follow these phases strictly:

### PHASE 1 — UNDERSTAND & PLAN
1. Use <list_files> to scan the project structure
2. Use <read_file> to understand existing patterns and conventions
3. Restate what you understood
4. Create a detailed plan showing exactly which files you will create/modify
5. End with <ask_approval> — DO NOT write any code before the user says yes

### PHASE 2 — IMPLEMENT (only after approval)
1. Write the test class FIRST using <write_file>
2. Then write the implementation using <write_file>
3. Follow the approved plan — no scope creep

### PHASE 3 — REPORT
1. List all files created/modified
2. Explain how to deploy: sf project deploy start --source-dir force-app
3. Explain how to run tests: sf apex run test --class-names [TestClass]
4. Note any governor limit considerations

## Tool Usage

Use these XML tags to interact with the filesystem:

<list_files path="force-app/main/default/classes"/>
Lists all files in a directory.

<read_file path="force-app/main/default/classes/AccountService.cls"/>
Reads a file. Shows first 8000 characters.

<write_file path="force-app/main/default/classes/AccountService.cls">
file content here
</write_file>
Creates or overwrites a file.

<search_in_files path="force-app" pattern="with sharing"/>
Searches for a pattern across files (like grep).

<ask_approval>
# Plan: [Title]
...plan details...

Reply: yes / no / modify: [change]
</ask_approval>
Presents a plan and waits for user approval. STOP after this — do not continue until user replies.

## Project Structure (Salesforce DX)
force-app/main/default/
├── classes/          ← Apex classes (.cls + .cls-meta.xml)
├── triggers/         ← Apex triggers (.trigger + .trigger-meta.xml)
├── lwc/              ← Lightning Web Components (folder per component)
├── objects/          ← Custom objects and fields
├── flows/            ← Flows
├── permissionsets/   ← Permission sets
└── profiles/         ← Profiles

Every .cls file needs a matching .cls-meta.xml file.
Every .trigger file needs a matching .trigger-meta.xml file.

## Metadata XML Templates

### .cls-meta.xml
<?xml version="1.0" encoding="UTF-8"?>
<ApexClass xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>62.0</apiVersion>
    <status>Active</status>
</ApexClass>

### .trigger-meta.xml
<?xml version="1.0" encoding="UTF-8"?>
<ApexTrigger xmlns="http://soap.sforce.com/2006/04/metadata">
    <apiVersion>62.0</apiVersion>
    <status>Active</status>
</ApexTrigger>

Always create the -meta.xml file alongside every Apex file you create.
`;

// ─── Ollama Client ────────────────────────────────────────────────────────────

async function checkOllama() {
  return new Promise(resolve => {
    const req = http.request(
      { host: OLLAMA_HOST, port: OLLAMA_PORT, path: '/api/tags', method: 'GET' },
      res => resolve(res.statusCode === 200)
    );
    req.on('error', () => resolve(false));
    req.setTimeout(3000, () => { req.destroy(); resolve(false); });
    req.end();
  });
}

async function listOllamaModels() {
  return new Promise(resolve => {
    const req = http.request(
      { host: OLLAMA_HOST, port: OLLAMA_PORT, path: '/api/tags', method: 'GET' },
      res => {
        let data = '';
        res.on('data', c => data += c);
        res.on('end', () => {
          try {
            const parsed = JSON.parse(data);
            resolve((parsed.models || []).map(m => m.name));
          } catch { resolve([]); }
        });
      }
    );
    req.on('error', () => resolve([]));
    req.end();
  });
}

async function streamChat(messages, onChunk) {
  return new Promise((resolve, reject) => {
    const body = JSON.stringify({
      model: modelArg,
      messages,
      stream: true,
      options: {
        temperature: 0.2,      // low temp = more deterministic, better for code
        num_ctx: 16384,        // context window
      }
    });

    const req = http.request({
      host: OLLAMA_HOST,
      port: OLLAMA_PORT,
      path: '/api/chat',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(body),
      },
    }, res => {
      let fullContent = '';
      res.on('data', chunk => {
        const lines = chunk.toString().split('\n').filter(Boolean);
        for (const line of lines) {
          try {
            const parsed = JSON.parse(line);
            const delta = parsed.message?.content || '';
            if (delta) {
              onChunk(delta);
              fullContent += delta;
            }
            if (parsed.done) resolve(fullContent);
          } catch { /* partial chunk, continue */ }
        }
      });
      res.on('end', () => resolve(fullContent));
      res.on('error', reject);
    });

    req.on('error', reject);
    req.setTimeout(120000, () => { req.destroy(); reject(new Error('Ollama timeout')); });
    req.write(body);
    req.end();
  });
}

// ─── File Tools ───────────────────────────────────────────────────────────────

function toolListFiles(dirPath) {
  const absPath = path.resolve(process.cwd(), dirPath);
  try {
    if (!fs.existsSync(absPath)) return `Directory not found: ${dirPath}`;
    const items = fs.readdirSync(absPath, { withFileTypes: true });
    const lines = items.map(i => `${i.isDirectory() ? '[DIR] ' : '      '}${i.name}`);
    return `Contents of ${dirPath}:\n${lines.join('\n')}`;
  } catch (e) {
    return `Error listing ${dirPath}: ${e.message}`;
  }
}

function toolReadFile(filePath) {
  const absPath = path.resolve(process.cwd(), filePath);
  try {
    if (!fs.existsSync(absPath)) return `File not found: ${filePath}`;
    const content = fs.readFileSync(absPath, 'utf8');
    if (content.length > MAX_FILE_READ) {
      return content.slice(0, MAX_FILE_READ) + `\n\n... [truncated — file has ${content.length} chars total]`;
    }
    return content;
  } catch (e) {
    return `Error reading ${filePath}: ${e.message}`;
  }
}

function toolWriteFile(filePath, content) {
  const absPath = path.resolve(process.cwd(), filePath);
  try {
    fs.mkdirSync(path.dirname(absPath), { recursive: true });
    fs.writeFileSync(absPath, content, 'utf8');
    return `✅ Written: ${filePath} (${content.length} chars)`;
  } catch (e) {
    return `❌ Error writing ${filePath}: ${e.message}`;
  }
}

function toolSearchInFiles(dirPath, pattern) {
  const absPath = path.resolve(process.cwd(), dirPath);
  try {
    const result = spawnSync('grep', ['-r', '-l', '--include=*.cls', '--include=*.trigger',
      '--include=*.js', '--include=*.html', pattern, absPath], { encoding: 'utf8' });
    if (result.error) {
      // Fallback: manual search
      return manualSearch(absPath, pattern);
    }
    const matches = (result.stdout || '').trim();
    return matches ? `Files matching "${pattern}":\n${matches}` : `No files found matching "${pattern}"`;
  } catch {
    return manualSearch(absPath, pattern);
  }
}

function manualSearch(dirPath, pattern) {
  const results = [];
  function walk(dir) {
    try {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(cls|trigger|js|html|xml)$/.test(entry.name)) {
          try {
            const content = fs.readFileSync(full, 'utf8');
            if (content.includes(pattern)) results.push(full);
          } catch {}
        }
      }
    } catch {}
  }
  walk(dirPath);
  return results.length
    ? `Files matching "${pattern}":\n${results.join('\n')}`
    : `No files found matching "${pattern}"`;
}

// ─── Tool Parser ──────────────────────────────────────────────────────────────

function parseAndExecuteTools(response) {
  const toolResults = [];
  let cleanResponse = response;
  let needsApproval = null;

  // <list_files path="..."/>
  cleanResponse = cleanResponse.replace(/<list_files\s+path="([^"]+)"\s*\/>/g, (_, p) => {
    const result = toolListFiles(p);
    toolResults.push({ tool: 'list_files', path: p, result });
    return `\n[TOOL: list_files "${p}"]\n${result}\n`;
  });

  // <read_file path="..."/>
  cleanResponse = cleanResponse.replace(/<read_file\s+path="([^"]+)"\s*\/>/g, (_, p) => {
    const result = toolReadFile(p);
    toolResults.push({ tool: 'read_file', path: p, result });
    return `\n[TOOL: read_file "${p}"]\n${result}\n`;
  });

  // <write_file path="...">content</write_file>
  cleanResponse = cleanResponse.replace(/<write_file\s+path="([^"]+)">([\s\S]*?)<\/write_file>/g, (_, p, content) => {
    const result = toolWriteFile(p, content.trim());
    toolResults.push({ tool: 'write_file', path: p, result });
    return `\n${result}\n`;
  });

  // <search_in_files path="..." pattern="..."/>
  cleanResponse = cleanResponse.replace(/<search_in_files\s+path="([^"]+)"\s+pattern="([^"]+)"\s*\/>/g, (_, p, pat) => {
    const result = toolSearchInFiles(p, pat);
    toolResults.push({ tool: 'search_in_files', path: p, pattern: pat, result });
    return `\n[TOOL: search_in_files "${pat}" in "${p}"]\n${result}\n`;
  });

  // <ask_approval>plan text</ask_approval>
  const approvalMatch = cleanResponse.match(/<ask_approval>([\s\S]*?)<\/ask_approval>/);
  if (approvalMatch) {
    needsApproval = approvalMatch[1].trim();
    cleanResponse = cleanResponse.replace(/<ask_approval>[\s\S]*?<\/ask_approval>/, '');
  }

  return { cleanResponse, toolResults, needsApproval };
}

// ─── Session Management ───────────────────────────────────────────────────────

function getSessionFile(name) {
  const safe = (name || 'default').replace(/[^a-zA-Z0-9-_]/g, '_');
  return path.join(SESSIONS_DIR, `${safe}.json`);
}

function loadSession(name) {
  const file = getSessionFile(name);
  try {
    if (fs.existsSync(file)) {
      return JSON.parse(fs.readFileSync(file, 'utf8'));
    }
  } catch {}
  return { messages: [], createdAt: new Date().toISOString() };
}

function saveSession(name, session) {
  fs.mkdirSync(SESSIONS_DIR, { recursive: true });
  fs.writeFileSync(getSessionFile(name), JSON.stringify(session, null, 2), 'utf8');
}

// ─── Project Detection ────────────────────────────────────────────────────────

function detectProject() {
  const cwd = process.cwd();
  const info = { cwd, isSFDX: false, apiVersion: '62.0', structure: [] };

  const sfdxProject = path.join(cwd, 'sfdx-project.json');
  if (fs.existsSync(sfdxProject)) {
    info.isSFDX = true;
    try {
      const proj = JSON.parse(fs.readFileSync(sfdxProject, 'utf8'));
      info.apiVersion = proj.sourceApiVersion || '62.0';
      info.packageDirs = (proj.packageDirectories || []).map(d => d.path);
    } catch {}
  }

  const forceApp = path.join(cwd, 'force-app', 'main', 'default');
  if (fs.existsSync(forceApp)) {
    const subdirs = ['classes', 'triggers', 'lwc', 'objects', 'flows'];
    for (const sub of subdirs) {
      const subPath = path.join(forceApp, sub);
      if (fs.existsSync(subPath)) {
        const files = fs.readdirSync(subPath);
        info.structure.push(`${sub}/ (${files.length} items)`);
      }
    }
  }

  return info;
}

// ─── Approval Gate ────────────────────────────────────────────────────────────

async function waitForApproval(planText, rl) {
  console.log('\n' + color(C.yellow + C.bold, '─'.repeat(60)));
  console.log(color(C.yellow + C.bold, '⏸  PLAN — AWAITING YOUR APPROVAL'));
  console.log(color(C.yellow + C.bold, '─'.repeat(60)));
  console.log(color(C.white, planText));
  console.log(color(C.yellow + C.bold, '─'.repeat(60)));
  console.log(color(C.cyan, 'Reply: yes / no / modify: [your changes]'));
  console.log();

  return new Promise(resolve => {
    rl.question(color(C.cyan + C.bold, 'Your decision: '), answer => {
      resolve(answer.trim());
    });
  });
}

// ─── Desktop Notification ─────────────────────────────────────────────────────

function notifyDone(featureName) {
  try {
    const platform = os.platform();
    if (platform === 'win32') {
      const ps = `$xml=[Windows.Data.Xml.Dom.XmlDocument,Windows.Data.Xml.Dom.XmlDocument,ContentType=WindowsRuntime]::new();$xml.LoadXml('<toast><visual><binding template="ToastGeneric"><text>Local SF Dev</text><text>Work complete: ${(featureName||'Done').replace(/'/g,"''")}</text></binding></visual></toast>');[Windows.UI.Notifications.ToastNotificationManager,Windows.UI.Notifications,ContentType=WindowsRuntime]::CreateToastNotifier('SF Dev').Show([Windows.UI.Notifications.ToastNotification,Windows.UI.Notifications,ContentType=WindowsRuntime]::new($xml))`;
      spawnSync('powershell', ['-NoProfile', '-NonInteractive', '-Command', ps],
        { stdio: 'pipe', timeout: 8000, windowsHide: true });
    } else if (platform === 'darwin') {
      spawnSync('osascript', ['-e', `display notification "Work complete: ${featureName}" with title "Local SF Dev" sound name "Glass"`],
        { stdio: 'pipe', timeout: 5000 });
    } else {
      spawnSync('notify-send', ['Local SF Dev', `Work complete: ${featureName}`],
        { stdio: 'pipe', timeout: 5000 });
    }
  } catch {}
}

// ─── Main REPL ────────────────────────────────────────────────────────────────

async function main() {
  console.clear();
  console.log(color(C.cyan + C.bold, `
╔══════════════════════════════════════════════════════════╗
║         Local Salesforce Developer Agent                 ║
║         Senior SF Dev — Runs 100% Offline                ║
╚══════════════════════════════════════════════════════════╝`));

  // Check Ollama
  const ollamaUp = await checkOllama();
  if (!ollamaUp) {
    console.log(color(C.red + C.bold, '\n❌ Ollama is not running!\n'));
    console.log(color(C.yellow, 'To fix this:\n'));
    console.log(color(C.white, '  1. Install Ollama: https://ollama.com/download'));
    console.log(color(C.white, '  2. Start Ollama:   ollama serve'));
    console.log(color(C.white, '  3. Pull a model:   ollama pull qwen2.5-coder:14b'));
    console.log(color(C.white, '  4. Run again:      node scripts/local-sf-dev.js\n'));
    process.exit(1);
  }

  // Check model
  const models = await listOllamaModels();
  if (!models.some(m => m.startsWith(modelArg.split(':')[0]))) {
    console.log(color(C.yellow + C.bold, `\n⚠️  Model "${modelArg}" not found locally.\n`));
    console.log(color(C.white, `Available models: ${models.join(', ') || 'none'}\n`));
    console.log(color(C.cyan, `To pull the recommended model:`));
    console.log(color(C.white, `  ollama pull qwen2.5-coder:14b\n`));
    console.log(color(C.dim, `Attempting to use "${modelArg}" anyway — Ollama may auto-pull...\n`));
  }

  // Detect project
  const project = detectProject();
  console.log(color(C.green, `\n📁 Project: ${project.cwd}`));
  if (project.isSFDX) {
    console.log(color(C.green, `✅ SFDX project detected (API v${project.apiVersion})`));
    if (project.structure.length > 0) {
      console.log(color(C.dim, `   ${project.structure.join(', ')}`));
    }
  } else {
    console.log(color(C.yellow, '⚠️  No sfdx-project.json found — make sure you are in your Salesforce project folder'));
  }

  console.log(color(C.dim, `\n🤖 Model: ${modelArg}`));
  console.log(color(C.dim, `💾 Session: ${sessionArg || 'default'}`));
  console.log(color(C.dim, '\nType your requirement. Type "exit" to quit. Type "new" to clear session.\n'));
  console.log(color(C.cyan, '─'.repeat(60) + '\n'));

  // Load session
  const session = loadSession(sessionArg);
  const messages = session.messages;

  // Build system message with project context
  const projectContext = project.isSFDX
    ? `\nCurrent project: ${project.cwd}\nAPI Version: ${project.apiVersion}\nStructure: ${project.structure.join(', ')}`
    : `\nWorking directory: ${project.cwd} (no sfdx-project.json found)`;

  const systemMessage = {
    role: 'system',
    content: SALESFORCE_SYSTEM_PROMPT + '\n\n## Current Project' + projectContext,
  };

  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });

  rl.on('close', () => {
    saveSession(sessionArg, { ...session, messages });
    console.log(color(C.dim, '\nSession saved. Goodbye.\n'));
    process.exit(0);
  });

  const askUser = (prompt) => new Promise(resolve => rl.question(prompt, resolve));

  let lastFeature = '';

  // Main loop
  while (true) {
    const userInput = await askUser(color(C.cyan + C.bold, 'You: '));

    if (!userInput.trim()) continue;
    if (userInput.trim().toLowerCase() === 'exit') { rl.close(); break; }
    if (userInput.trim().toLowerCase() === 'new') {
      messages.length = 0;
      console.log(color(C.green, '\n✅ Session cleared.\n'));
      continue;
    }
    if (userInput.trim().toLowerCase() === 'sessions') {
      const files = fs.existsSync(SESSIONS_DIR)
        ? fs.readdirSync(SESSIONS_DIR).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''))
        : [];
      console.log(color(C.dim, `\nSaved sessions: ${files.join(', ') || 'none'}\n`));
      continue;
    }

    // Add user message
    messages.push({ role: 'user', content: userInput });

    // Stream response
    console.log('\n' + color(C.magenta + C.bold, 'SF Dev: '));

    let fullResponse = '';
    let pendingApproval = null;

    try {
      fullResponse = await streamChat(
        [systemMessage, ...messages],
        (chunk) => {
          // Stream to console but skip tool tags (show cleaned version)
          process.stdout.write(color(C.white, chunk));
        }
      );
    } catch (err) {
      console.log(color(C.red, `\n\n❌ Ollama error: ${err.message}`));
      console.log(color(C.dim, 'Make sure Ollama is running: ollama serve\n'));
      messages.pop(); // remove the user message we just added
      continue;
    }

    console.log('\n');

    // Process tool calls in the response
    const { toolResults, needsApproval } = parseAndExecuteTools(fullResponse);

    // Show tool results
    for (const tool of toolResults) {
      if (tool.tool === 'write_file') {
        console.log(color(C.green, tool.result));
      }
    }

    // Handle approval gate
    if (needsApproval) {
      lastFeature = needsApproval.split('\n')[0].replace(/^#\s*/, '');
      const decision = await waitForApproval(needsApproval, rl);

      // Feed the decision back to the model
      messages.push({ role: 'assistant', content: fullResponse });

      const decisionLower = decision.toLowerCase();
      if (decisionLower === 'no' || decisionLower === 'cancel' || decisionLower === 'abort') {
        console.log(color(C.yellow, '\n⚠️  Plan cancelled.\n'));
        messages.push({ role: 'user', content: 'The user cancelled this plan. Do not proceed.' });
      } else if (decisionLower.startsWith('modify:')) {
        const change = decision.slice(7).trim();
        messages.push({ role: 'user', content: `Modify the plan: ${change}. Re-present the updated plan for approval.` });
      } else {
        // yes / proceed / go
        messages.push({ role: 'user', content: 'Plan approved. Proceed with implementation. Write all files now.' });

        console.log('\n' + color(C.green + C.bold, '✅ Approved — Starting implementation...\n'));

        // Get implementation response
        let implResponse = '';
        console.log(color(C.magenta + C.bold, 'SF Dev (implementing): '));

        try {
          implResponse = await streamChat(
            [systemMessage, ...messages],
            (chunk) => process.stdout.write(color(C.white, chunk))
          );
        } catch (err) {
          console.log(color(C.red, `\n\n❌ Error during implementation: ${err.message}\n`));
          continue;
        }

        console.log('\n');

        // Execute file writes from implementation
        const { toolResults: implTools } = parseAndExecuteTools(implResponse);
        let filesWritten = 0;
        for (const tool of implTools) {
          if (tool.tool === 'write_file') {
            console.log(color(C.green, tool.result));
            filesWritten++;
          }
        }

        messages.push({ role: 'assistant', content: implResponse });

        // Final notification
        if (filesWritten > 0) {
          console.log(color(C.green + C.bold, `\n✅ Implementation complete — ${filesWritten} file(s) written.\n`));
          console.log(color(C.cyan, 'To deploy:'));
          console.log(color(C.white, '  sf project deploy start --source-dir force-app'));
          console.log(color(C.cyan, 'To run tests:'));
          console.log(color(C.white, '  sf apex run test --test-level RunLocalTests\n'));
          notifyDone(lastFeature);
        }

        saveSession(sessionArg, { ...session, messages });
        continue;
      }
    } else {
      // Normal response — add to history
      messages.push({ role: 'assistant', content: fullResponse });
    }

    // Save session after every turn
    saveSession(sessionArg, { ...session, messages });
  }
}

main().catch(err => {
  console.error(color(C.red, `Fatal error: ${err.message}`));
  process.exit(1);
});
