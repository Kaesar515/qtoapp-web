// Shared by Astro and Node release checks; keep one actual Android destination.
/** @satisfies {import('./site').SiteConfiguration} */
export const siteConfig = {
  productName: 'QtO',
  canonicalOrigin: 'https://qtoapp.de',
  supportEmail: 'support@qtoapp.de',
  operator: {
    name: 'Ali Ajib',
    addressLines: ['c/o Federsitz', 'Marcel Schütte', 'Graefenhainweg 7A', '30519 Hannover'],
  },
  androidAvailability: { status: 'unavailable' },
};
