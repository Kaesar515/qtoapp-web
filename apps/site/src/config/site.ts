export type AndroidAvailability =
  | { status: 'unavailable' }
  | { status: 'testing'; invitationUrl: `https://${string}` }
  | { status: 'public'; playStoreUrl: `https://${string}` };

export interface SiteConfiguration {
  productName: string;
  canonicalOrigin: `https://${string}`;
  supportEmail: string;
  operator: {
    name: string;
    addressLines: string[];
  };
  androidAvailability: AndroidAvailability;
}

export { siteConfig } from './site-config.mjs';
