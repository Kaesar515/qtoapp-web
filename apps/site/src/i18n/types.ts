export const localeCodes = ['en', 'de', 'ar', 'ru'] as const;
export type Locale = (typeof localeCodes)[number];
export type Direction = 'ltr' | 'rtl';

export const pageKeys = [
  'home',
  'support',
  'beta-feedback',
  'privacy',
  'impressum',
  'ai-reporting',
  'accessibility',
] as const;
export type PageKey = (typeof pageKeys)[number];
export type ReleaseMode = 'draft' | 'production';

export interface MetaCopy {
  title: string;
  description: string;
}

export interface TitledBody {
  title: string;
  body: string;
}

export interface LocaleMeta {
  code: Locale;
  nativeLabel: string;
  direction: Direction;
}

export interface Messages {
  locale: Locale;
  common: {
    brandName: string;
    skipToContent: string;
    languageSelector: string;
    currentLanguage: string;
    illustrativeExample: string;
    emailAddress: string;
    draftNotice: string;
    backToHome: string;
    onThisPage: string;
    footerProduct: string;
    footerHelp: string;
    footerLegal: string;
  };
  navigation: Record<PageKey, string>;
  download: {
    unavailable: { label: string; status: string };
    testing: { label: string; status: string };
    public: { label: string; status: string };
  };
  home: {
    preview: {
      eyebrow: string;
      notesLabel: string;
      note: string;
      caption: string;
      navigationLabel: string;
      tabs: [string, string, string, string, string];
      androidNav: string;
      closingPayoff: string;
    };
    visual: {
      workflowLink: string;
      featuresLink: string;
      menu: string;
      localHeading: string;
      localLabel: string;
      faqLabel: string;
      closingHeading: string;
    };
    localFlow: {
      deviceLabel: string;
      inputLabel: string;
      modelLabel: string;
      reviewLabel: string;
      connectionLabel: string;
      connections: [string, string, string];
      caption: string;
    };
    branching: {
      eyebrow: string;
      heading: string;
      intro: string;
      sourceLabel: string;
      source: string;
      playLabel: string;
      replayLabel: string;
      destinations: [TitledBody & { label: string }, TitledBody & { label: string }, TitledBody & { label: string }];
    };
    meta: MetaCopy;
    eyebrow: string;
    heading: string;
    intro: string;
    workflowHeading: string;
    workflow: [TitledBody, TitledBody, TitledBody, TitledBody];
    boundaries: [TitledBody, TitledBody, TitledBody, TitledBody];
    featuresHeading: string;
    features: [TitledBody, TitledBody, TitledBody, TitledBody];
    faqHeading: string;
    faq: Array<{ question: string; answer: string }>;
    demo: {
      label: string;
      originalLabel: string;
      original: string;
      workflowOriginal: string;
      refinedLabel: string;
      refined: string;
      workflowRefined: string;
      suggestionsLabel: string;
      suggestions: string[];
      workflowSuggestions: string[];
      confirm: string;
      confirmed: string;
      reset: string;
    };
  };
  support: {
    meta: MetaCopy;
    heading: string;
    intro: string;
    privacyWarning: string;
    contactLabel: string;
    topics: TitledBody[];
  };
  feedback: {
    meta: MetaCopy;
    heading: string;
    intro: string;
    privacyWarning: string;
    template: string;
    copyAction: string;
    emailAction: string;
    nextStep: string;
    copiedStatus: string;
    copyFailedStatus: string;
  };
  privacy: {
    meta: MetaCopy;
    heading: string;
    draftNotice: string;
    intro: string;
    sections: TitledBody[];
  };
  impressum: {
    meta: MetaCopy;
    heading: string;
    draftNotice: string;
    body: string;
    contactLabel: string;
  };
  aiReporting: {
    meta: MetaCopy;
    heading: string;
    intro: string;
    status: string;
    details: TitledBody[];
    action: string;
  };
  accessibility: {
    meta: MetaCopy;
    heading: string;
    draftNotice: string;
    intro: string;
    items: TitledBody[];
    contact: string;
  };
  errors: {
    notFoundTitle: string;
    notFoundBody: string;
    invalidLocale: string;
    copyFailed: string;
  };
  alt: {
    logo: string;
    thoughtPath: string;
    onDeviceProcessing: string;
  };
}
