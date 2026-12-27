import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

function readConfiguredPort() {
  if (process.env.PORT) return process.env.PORT;
  const envPath = path.join(rootDir, '.env');
  if (fs.existsSync(envPath)) {
    const content = fs.readFileSync(envPath, 'utf8');
    const match = content.match(/^PORT=(\d+)\s*$/m);
    if (match) return match[1];
  }
  return '5001';
}

const backendPort = readConfiguredPort();
const healthUrl = `http://127.0.0.1:${backendPort}/api/health`;
const children = [];
let exiting = false;

function signalChild(child, signal) {
  if (!child?.pid) return;
  try {
    if (process.platform !== 'win32') {
      process.kill(-child.pid, signal);
    } else {
      child.kill(signal);
    }
  } catch {
    // Process already exited.
  }
}

function shutdown(signal) {
  if (exiting) return;
  exiting = true;
  for (const child of children) {
    signalChild(child, signal);
  }
  setTimeout(() => process.exit(process.exitCode || 0), 600).unref?.();
}

function startWorkspace(workspace) {
  const child = spawn(npmCmd, ['run', 'dev', `--workspace=${workspace}`], {
    stdio: 'inherit',
    detached: process.platform !== 'win32',
  });
  children.push(child);
  child.on('exit', (code) => {
    if (!exiting && code && code !== 0) {
      process.exitCode = code;
      shutdown('SIGTERM');
    }
  });
  return child;
}

async function waitForBackend(timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline && !exiting) {
    try {
      const res = await fetch(healthUrl);
      if (res.ok) return true;
    } catch {
      // Backend is still starting up.
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

async function main() {
  console.log(`[dev] Starting backend on port ${backendPort}...`);
  startWorkspace('server');

  // Wait for /api/health so Vite never proxies an already-open tab into ECONNREFUSED on boot.
  const ready = await waitForBackend();
  if (exiting) return;

  if (!ready) {
    console.error(`[dev] Backend did not respond at ${healthUrl} within 15s.`);
  } else {
    console.log(`[dev] Backend ready at http://localhost:${backendPort}. Starting frontend...`);
  }

  startWorkspace('client');
}

main();
