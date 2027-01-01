export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;

  // Prefer in-process Express when this Next app is the hosted entrypoint.
  if (process.env.SABEEL_EMBED_API === '0') {
    const { startHostedApi } = await import('../../scripts/start-api.mjs');
    await startHostedApi();
    return;
  }

  process.env.SABEEL_EMBED_API = process.env.SABEEL_EMBED_API || '1';
  process.env.DEMO_ACCOUNTS_ENABLED = process.env.DEMO_ACCOUNTS_ENABLED || 'true';
  process.env.OTP_DEV_CODE = process.env.OTP_DEV_CODE || '123456';

  try {
    const { warmHostedExpress } = await import('../../lib/hostedExpress.js');
    await warmHostedExpress();
  } catch (error) {
    console.error('Failed to warm hosted Express API', error);
  }
}
