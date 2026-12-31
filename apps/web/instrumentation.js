export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  const { startHostedApi } = await import('../../scripts/start-api.mjs');
  await startHostedApi();
}
