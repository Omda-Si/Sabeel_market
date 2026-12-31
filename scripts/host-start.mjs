import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { startHostedApi } from './start-api.mjs';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const webRoot = path.join(repoRoot, 'apps/web');
const port = process.env.PORT || '3000';

process.env.API_PROXY_TARGET = process.env.API_PROXY_TARGET || 'http://127.0.0.1:4000';
process.env.API_PORT = process.env.API_PORT || '4000';

await startHostedApi();

const web = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['next', 'start', '--hostname', '0.0.0.0', '--port', String(port)],
  {
    cwd: webRoot,
    env: {
      ...process.env,
      PORT: String(port),
      API_PROXY_TARGET: process.env.API_PROXY_TARGET,
    },
    stdio: 'inherit',
  },
);

function shutdown() {
  web.kill('SIGTERM');
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

web.on('exit', (code) => {
  process.exit(code ?? 0);
});
