#!/usr/bin/env node
/**
 * dev-complete-notify.js
 *
 * Fires a desktop notification when the ai-developer agent reports work complete.
 * Triggered on the Stop event — reads the stop payload from stdin and checks
 * if the response contains the completion marker ("Work Complete").
 *
 * Cross-platform: Windows (PowerShell toast), macOS (osascript), Linux (notify-send)
 */

'use strict';

const { execSync } = require('child_process');
const os = require('os');

// Read stdin (Stop event payload is passed as JSON)
let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', chunk => { input += chunk; });
process.stdin.on('end', () => {
  try {
    const payload = JSON.parse(input || '{}');
    const stopReason = payload.stop_reason || '';
    const response = payload.response || payload.message || '';

    // Only notify if the response contains the completion marker
    const isWorkComplete = (
      response.includes('Work Complete') ||
      response.includes('✅ Work Complete') ||
      response.includes('# ✅ Work Complete')
    );

    if (!isWorkComplete) {
      process.exit(0);
    }

    // Extract feature name from the completion header if present
    const match = response.match(/Work Complete[:\s]+([^\n]+)/);
    const featureName = match ? match[1].trim() : 'Task finished';

    sendNotification('AI Developer — Work Complete', featureName);
  } catch {
    // Non-JSON input or parse error — check raw text
    if (
      input.includes('Work Complete') ||
      input.includes('✅ Work Complete')
    ) {
      sendNotification('AI Developer', 'Work Complete');
    }
  }
  process.exit(0);
});

/**
 * Send a desktop notification cross-platform.
 */
function sendNotification(title, message) {
  const platform = os.platform();

  try {
    if (platform === 'win32') {
      notifyWindows(title, message);
    } else if (platform === 'darwin') {
      notifyMac(title, message);
    } else {
      notifyLinux(title, message);
    }
  } catch (err) {
    // Notification failed — not critical, swallow silently
    process.stderr.write(`[dev-complete-notify] notification failed: ${err.message}\n`);
  }
}

/**
 * Windows toast notification via PowerShell (no external packages required).
 * Works on Windows 10 and Windows 11.
 */
function notifyWindows(title, message) {
  const safe = str => str.replace(/'/g, "''").replace(/`/g, '``');
  const ps = `
$title   = '${safe(title)}'
$message = '${safe(message)}'

# Load WinRT assemblies
$null = [Windows.UI.Notifications.ToastNotificationManager,  Windows.UI.Notifications, ContentType = WindowsRuntime]
$null = [Windows.Data.Xml.Dom.XmlDocument, Windows.Data.Xml.Dom.XmlDocument, ContentType = WindowsRuntime]

$template = @"
<toast activationType="background">
  <visual>
    <binding template="ToastGeneric">
      <text>$title</text>
      <text>$message</text>
    </binding>
  </visual>
</toast>
"@

$xml = [Windows.Data.Xml.Dom.XmlDocument]::new()
$xml.LoadXml($template)
$toast = [Windows.UI.Notifications.ToastNotification]::new($xml)
[Windows.UI.Notifications.ToastNotificationManager]::CreateToastNotifier('Claude Code AI Developer').Show($toast)
`;

  execSync(`powershell -NoProfile -NonInteractive -Command "${ps.replace(/"/g, '\\"').replace(/\n/g, ' ')}"`, {
    timeout: 8000,
    windowsHide: true,
    stdio: 'pipe',
  });
}

/**
 * macOS notification via osascript.
 */
function notifyMac(title, message) {
  const safe = str => str.replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  execSync(
    `osascript -e 'display notification "${safe(message)}" with title "${safe(title)}" sound name "Glass"'`,
    { timeout: 5000, stdio: 'pipe' }
  );
}

/**
 * Linux notification via notify-send.
 */
function notifyLinux(title, message) {
  const safe = str => str.replace(/"/g, '\\"');
  execSync(
    `notify-send "${safe(title)}" "${safe(message)}" --icon=dialog-information --expire-time=8000`,
    { timeout: 5000, stdio: 'pipe' }
  );
}
