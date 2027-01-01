import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const apiRoot = path.join(repoRoot, 'apps/api');
const apiPort = process.env.API_PORT || '4000';

let startPromise;

async function waitForHealth(timeoutMs = 60000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(`http://127.0.0.1:${apiPort}/health`);
      if (response.ok) return;
    } catch {
      // API is still booting.
    }
    await new Promise((resolve) => setTimeout(resolve, 400));
  }
  throw new Error(`Sabeel API did not become healthy on port ${apiPort}`);
}

export function startHostedApi() {
  if (startPromise) return startPromise;
  startPromise = (async () => {
    try {
      const health = await fetch(`http://127.0.0.1:${apiPort}/health`);
      if (health.ok) return;
    } catch {
      // Start a new API process.
    }

    const child = spawn(process.execPath, ['src/index.js'], {
      cwd: apiRoot,
      env: {
        ...process.env,
        API_PORT: apiPort,
        PORT: apiPort,
        API_HOST: '127.0.0.1',
        API_PROXY_TARGET: `http://127.0.0.1:${apiPort}`,
        // Hosted: demo buyer phone (+966500000002); each login is isolated. Never return OTP in responses.
        DEMO_ACCOUNTS_ENABLED: process.env.DEMO_ACCOUNTS_ENABLED || 'true',
        OTP_DEV_CODE: process.env.OTP_DEV_CODE || '123456',
      },
      stdio: 'inherit',
    });
    child.on('exit', (code, signal) => {
      startPromise = undefined;
      if (code && code !== 0) {
        console.error(`Sabeel API exited with code ${code}${signal ? ` (${signal})` : ''}`);
      }
    });
    await waitForHealth();
  })();
  return startPromise;
}
