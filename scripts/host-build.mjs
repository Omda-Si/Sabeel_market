import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

function run(command, args, extraEnv = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, {
      cwd: repoRoot,
      env: { ...process.env, ...extraEnv },
      stdio: 'inherit',
    });
    child.on('error', reject);
    child.on('exit', (code) => {
      if (code === 0) resolve();
      else reject(new Error(`${command} ${args.join(' ')} exited with ${code}`));
    });
  });
}

await run('npm', ['run', 'db:generate']);

// Build the root Next.js app so `.next` lands where the host expects it.
await run(
  process.platform === 'win32' ? 'npx.cmd' : 'npx',
  ['next', 'build'],
  {
    API_PROXY_TARGET: process.env.API_PROXY_TARGET || 'http://127.0.0.1:4000',
  },
);

if (process.env.DATABASE_URL) {
  await run('npm', ['run', 'db:migrate:deploy']);
  await run('npm', ['run', 'db:seed']);
} else {
  console.log('host-build: DATABASE_URL is unset; migrate and seed will run when the API starts');
}
