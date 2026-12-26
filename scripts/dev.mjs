import { spawn } from 'node:child_process';

const children = [
  spawn('npm', ['run', 'dev', '--workspace=server'], { stdio: 'inherit', shell: true }),
  spawn('npm', ['run', 'dev', '--workspace=client'], { stdio: 'inherit', shell: true }),
];

let exiting = false;

function shutdown(signal) {
  if (exiting) return;
  exiting = true;
  for (const child of children) {
    if (!child.killed) {
      child.kill(signal);
    }
  }
  setTimeout(() => process.exit(0), 500);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

for (const child of children) {
  child.on('exit', (code) => {
    if (!exiting && code && code !== 0) {
      shutdown('SIGTERM');
      process.exitCode = code;
    }
  });
}
