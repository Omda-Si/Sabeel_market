import { env } from '../../config/env.js';
import { consoleSmsProvider } from './console.js';
import { unifonicSmsProvider } from './unifonic.js';

export function getSmsProvider() {
  if (env.smsProvider === 'unifonic') return unifonicSmsProvider;
  return consoleSmsProvider;
}

export { consoleSmsProvider };
