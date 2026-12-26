import { spawn } from 'node:child_process';

const npmCmd = process.platform === 'win32' ? 'npm.cmd' : 'npm';

const children = [
  spawn(npmCmd, ['run', 'dev', '--workspace=server'], {
    stdio: 'inherit',
    detached: process.platform !== 'win32',
  }),
  spawn(npmCmd, ['run', 'dev', '--workspace=client'], {
    stdio: 'inherit',
    detached: process.platform !== 'win32',
  }),
];

let exiting = false;

function signalChild(child, signal) {
  if (!child.pid) return;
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

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const child of children) {
  child.on('exit', (code) => {
    if (!exiting && code && code !== 0) {
      process.exitCode = code;
      shutdown('SIGTERM');
    }
  });
}
