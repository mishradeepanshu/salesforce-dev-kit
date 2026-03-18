#!/usr/bin/env node
/**
 * install.js — Salesforce Dev Kit Installer
 *
 * Copies all agents, commands, rules, and scripts to the right
 * locations on any machine (Windows, macOS, Linux).
 *
 * Usage:
 *   node install.js
 */

'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

// ─── Colors ───────────────────────────────────────────────────────────────────
const C = {
  reset:  '\x1b[0m',
  bold:   '\x1b[1m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  red:    '\x1b[31m',
  cyan:   '\x1b[36m',
  dim:    '\x1b[2m',
};
const ok   = str => console.log(`${C.green}  ✅ ${str}${C.reset}`);
const warn = str => console.log(`${C.yellow}  ⚠️  ${str}${C.reset}`);
const err  = str => console.log(`${C.red}  ❌ ${str}${C.reset}`);
const info = str => console.log(`${C.cyan}  ${str}${C.reset}`);
const dim  = str => console.log(`${C.dim}  ${str}${C.reset}`);

// ─── Paths ────────────────────────────────────────────────────────────────────
const KIT_ROOT    = __dirname;
const CLAUDE_ROOT = path.join(os.homedir(), '.claude');

const DESTINATIONS = {
  agents:   path.join(CLAUDE_ROOT, 'agents'),
  commands: path.join(CLAUDE_ROOT, 'commands'),
  rules:    path.join(CLAUDE_ROOT, 'rules', 'salesforce'),
  script:   CLAUDE_ROOT,
};

// ─── Files to install ─────────────────────────────────────────────────────────
const FILES = [
  // [source relative to KIT_ROOT, destination dir, display name]
  ['agents/ai-developer.md',    'agents',   'ai-developer agent'],
  ['agents/sf-orchestrator.md', 'agents',   'sf-orchestrator agent (brain)'],
  ['agents/sf-reviewer.md',     'agents',   'sf-reviewer agent'],
  ['agents/sf-security.md',     'agents',   'sf-security agent'],
  ['agents/sf-deployer.md',     'agents',   'sf-deployer agent'],
  ['agents/sf-debug.md',        'agents',   'sf-debug agent'],
  ['agents/sf-doc.md',          'agents',   'sf-doc agent'],
  ['commands/sf.md',            'commands', '/sf command (master pipeline)'],
  ['commands/dev.md',           'commands', '/dev command'],
  ['commands/sf-review.md',     'commands', '/sf-review command'],
  ['commands/sf-security.md',   'commands', '/sf-security command'],
  ['commands/sf-deploy.md',     'commands', '/sf-deploy command'],
  ['commands/sf-debug.md',      'commands', '/sf-debug command'],
  ['commands/sf-doc.md',        'commands', '/sf-doc command'],
  ['rules/governor-limits.md',  'rules',    'governor-limits rule'],
  ['rules/coding-standards.md', 'rules',    'coding-standards rule'],
  ['rules/security.md',         'rules',    'security rule'],
  ['rules/testing.md',          'rules',    'testing rule'],
  ['scripts/local-sf-dev.js',   'script',   'local-sf-dev.js (offline agent)'],
];

// ─── Helpers ──────────────────────────────────────────────────────────────────
function copyFile(src, destDir, label) {
  try {
    fs.mkdirSync(destDir, { recursive: true });
    const destFile = path.join(destDir, path.basename(src));
    fs.copyFileSync(src, destFile);
    ok(label);
    return true;
  } catch (e) {
    err(`${label} — ${e.message}`);
    return false;
  }
}

function checkNodeVersion() {
  const [major] = process.versions.node.split('.').map(Number);
  if (major < 16) {
    warn(`Node.js v${process.versions.node} detected. v16+ recommended.`);
  }
}

function checkClaudeCode() {
  try {
    const { execSync } = require('child_process');
    execSync('claude --version', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

function checkOllama() {
  try {
    const { execSync } = require('child_process');
    execSync('ollama --version', { stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────
function main() {
  console.log(`
${C.cyan}${C.bold}╔══════════════════════════════════════════════════════════╗
║          Salesforce Dev Kit — Installer                  ║
╚══════════════════════════════════════════════════════════╝${C.reset}
`);

  // Node version check
  checkNodeVersion();

  // Show install destination
  info(`Installing to: ${CLAUDE_ROOT}`);
  console.log();

  // Install all files
  let passed = 0;
  let failed = 0;

  console.log(`${C.bold}Installing files...${C.reset}`);
  for (const [relSrc, destKey, label] of FILES) {
    const src  = path.join(KIT_ROOT, relSrc);
    const dest = DESTINATIONS[destKey];

    if (!fs.existsSync(src)) {
      err(`${label} — source file not found: ${relSrc}`);
      failed++;
      continue;
    }

    const success = copyFile(src, dest, label);
    if (success) passed++; else failed++;
  }

  // Summary
  console.log();
  console.log(`${C.bold}Result: ${C.green}${passed} installed${C.reset}${failed > 0 ? `, ${C.red}${failed} failed${C.reset}` : ''}`);
  console.log();

  if (failed > 0) {
    warn('Some files failed to install. Check permissions on ' + CLAUDE_ROOT);
    console.log();
  }

  // Check Claude Code
  console.log(`${C.bold}Checking dependencies...${C.reset}`);
  const hasClaudeCode = checkClaudeCode();
  if (hasClaudeCode) {
    ok('Claude Code is installed');
  } else {
    warn('Claude Code not found — install it from: https://claude.ai/download');
  }

  // Check Ollama (optional — only needed for offline mode)
  const hasOllama = checkOllama();
  if (hasOllama) {
    ok('Ollama is installed (offline mode ready)');
  } else {
    dim('Ollama not installed — optional, needed only for offline mode');
    dim('Install from: https://ollama.com/download');
  }

  // Next steps
  console.log(`
${C.cyan}${C.bold}══════════════════════════════════════════════════════════
  Next Steps
══════════════════════════════════════════════════════════${C.reset}

${C.bold}1. Online Mode (uses Claude — requires internet)${C.reset}
   Open any Salesforce project in Claude Code and type:

   ${C.cyan}/sf Build an Apex trigger on Account...${C.reset}

${C.bold}2. Offline Mode (uses local Ollama LLM — no internet)${C.reset}
   a. Install Ollama:      https://ollama.com/download
   b. Pull a model:        ${C.cyan}ollama pull qwen2.5-coder:14b${C.reset}
   c. Start Ollama:        ${C.cyan}ollama serve${C.reset}
   d. Run the agent from inside your Salesforce project:
                           ${C.cyan}node ~/.claude/local-sf-dev.js${C.reset}
      Windows:             ${C.cyan}node "%USERPROFILE%\\.claude\\local-sf-dev.js"${C.reset}

${C.bold}All available commands (in Claude Code):${C.reset}
   ${C.cyan}/sf${C.reset}            Full pipeline (plan → implement → review → deploy → doc)
   ${C.cyan}/dev${C.reset}           Plan + implement only
   ${C.cyan}/sf-review${C.reset}     Code review
   ${C.cyan}/sf-security${C.reset}   Security scan
   ${C.cyan}/sf-deploy${C.reset}     Deploy to org
   ${C.cyan}/sf-debug${C.reset}      Analyze debug log
   ${C.cyan}/sf-doc${C.reset}        Generate documentation

${C.dim}For full documentation see: docs/local-sf-dev.md${C.reset}
`);
}

main();
