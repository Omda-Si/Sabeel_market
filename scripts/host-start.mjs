import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = process.env.PORT || '3000';

process.env.SABEEL_EMBED_API = process.env.SABEEL_EMBED_API || '1';
process.env.DEMO_ACCOUNTS_ENABLED = process.env.DEMO_ACCOUNTS_ENABLED || 'true';
process.env.OTP_DEV_CODE = process.env.OTP_DEV_CODE || '123456';

const web = spawn(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['next', 'start', '--hostname', '0.0.0.0', '--port', String(port)],
  {
    cwd: repoRoot,
    env: {
      ...process.env,
      PORT: String(port),
      SABEEL_EMBED_API: process.env.SABEEL_EMBED_API,
      DEMO_ACCOUNTS_ENABLED: process.env.DEMO_ACCOUNTS_ENABLED,
      OTP_DEV_CODE: process.env.OTP_DEV_CODE,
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
