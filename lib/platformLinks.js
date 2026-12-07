// One place for every platform link.
// These are the CeylonTraders referral / invitation links — change them here
// and every card on the site (home, dashboard, footer) follows.

export const PLATFORM_LINKS = {
  Exness: 'https://one.toexness.com/a/v5fmmhvxcw',
  Neex: 'https://cp.neex.com/register/index?invitationCode=ZNGXUQVF',
  Binance: 'https://www.binance.com/join?ref=748947492',
  Mexc: 'https://www.mexc.com/acquisition/custom-sign-up?shareCode=mexc-3svGf',
  Weex: 'https://www.weex.com/en/register?vipCode=stbf',
};

export function platformUrl(name) {
  return PLATFORM_LINKS[name] || '#';
}

export const PLATFORM_NAMES = ['Exness', 'Neex', 'Mexc', 'Weex', 'Binance'];
