// Shared by Astro and Node release checks; keep one actual Android destination.
/** @satisfies {import('./site').SiteConfiguration} */
export const siteConfig = {
  productName: 'QtO',
  canonicalOrigin: 'https://qtoapp.de',
  supportEmail: 'support@qtoapp.de',
  androidAvailability: { status: 'unavailable' },
};
