export type AndroidAvailability =
  | { status: 'unavailable' }
  | { status: 'testing'; invitationUrl: `https://${string}` }
  | { status: 'public'; playStoreUrl: `https://${string}` };

export const siteConfig = {
  productName: 'QtO',
  canonicalOrigin: 'https://qtoapp.de',
  supportEmail: 'support@qtoapp.de',
  androidAvailability: { status: 'unavailable' },
} as const satisfies {
  productName: string;
  canonicalOrigin: `https://${string}`;
  supportEmail: string;
  androidAvailability: AndroidAvailability;
};
