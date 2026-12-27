const SAUDI_MOBILE = /^(?:\+?966|0)?5\d{8}$/;

export function normalizeSaudiPhone(input) {
  const digits = String(input || '').replace(/[^\d+]/g, '');
  if (!SAUDI_MOBILE.test(digits.replace(/^\+/, '')) && !SAUDI_MOBILE.test(digits)) {
    return null;
  }
  const national = digits.replace(/^\+/, '').replace(/^966/, '').replace(/^0/, '');
  if (!/^5\d{8}$/.test(national)) return null;
  return `+966${national}`;
}
