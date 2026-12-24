// Shared by Astro and Node release checks; keep one actual Android destination.
/** @satisfies {import('./site').SiteConfiguration} */
export const siteConfig = {
  productName: 'QtO',
  canonicalOrigin: 'https://qtoapp.de',
  supportEmail: 'support@qtoapp.de',
  appRepository: 'https://github.com/Kaesar515/QtO',
  privacyNoticeLinks: [
    { name: 'Vercel', url: 'https://vercel.com/legal/privacy-notice' },
    { name: 'Porkbun', url: 'https://porkbun.com/legal/agreement/privacy_policy' },
    { name: 'Google', url: 'https://policies.google.com/privacy' },
  ],
  operator: {
    name: 'Ali Ajib',
    addressLines: ['c/o Federsitz', 'Marcel Schütte', 'Graefenhainweg 7A', '30519 Hannover'],
  },
  androidAvailability: { status: 'public', playStoreUrl: 'https://play.google.com/store/apps/details?id=de.qtoapp.qto' },
};
