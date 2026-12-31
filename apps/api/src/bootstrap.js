import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ensureJwtSecrets } from './lib/hostedSecrets.js';

const apiRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: apiRoot,
      env: process.env,
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} exited with ${code}`));
    });
  });
}

export async function prepareRuntime() {
  if (!process.env.DATABASE_URL) {
    throw new Error('Missing required environment variable: DATABASE_URL');
  }

  if (process.env.CURSOR_APP_ID && !process.env.OTP_DEV_CODE) {
    process.env.OTP_DEV_CODE = '123456';
  }
  if (!process.env.PAYMENT_PROVIDER) {
    process.env.PAYMENT_PROVIDER = 'mock';
  }

  await run('npx', ['prisma', 'migrate', 'deploy']);
  await ensureJwtSecrets();
  if (process.env.SABEEL_SKIP_SEED !== '1') {
    await run('npx', ['prisma', 'db', 'seed']);
  }
}
