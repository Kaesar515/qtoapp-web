const locales = ['en', 'de', 'ar', 'ru'];
const datedSections = ['legal', 'mailbox', 'features', 'assets', 'design', 'host'];

function isDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value && parsed <= new Date();
}

function hasReference(value) {
  return typeof value === 'string' && value.trim().length >= 3 && value.length <= 200;
}

export function validatePublicationEvidence(value, build) {
  const errors = [];
  if (!value || typeof value !== 'object' || Array.isArray(value)) return ['evidence must be a JSON object'];
  if (value.syntheticTestOnly === true) errors.push('synthetic test evidence cannot approve publication');
  if (value.schemaVersion !== 1) errors.push('schemaVersion must equal 1');
  if (!['prelaunch', 'testing', 'public'].includes(value.publicationState)) errors.push('publicationState is invalid');

  if (value.approval?.approved !== true) errors.push('publication approval is missing');
  if (!isDate(value.approval?.date)) errors.push('publication approval date is invalid');
  if (!hasReference(value.approval?.evidence)) errors.push('publication approval evidence is missing');
  if (!/^[a-f0-9]{64}$/.test(value.approval?.reviewedContentSha256 ?? '')) errors.push('reviewed content SHA-256 is missing or invalid');
  if (!build) errors.push('actual build configuration is required');
  else {
    if (value.approval?.reviewedContentSha256 !== build.reviewedContentSha256) errors.push('approval does not match reviewed build content');
    if (value.host?.canonicalOrigin !== build.canonicalOrigin) errors.push('approval does not match configured canonical origin');
    const configured = build.androidAvailability;
    if (value.android?.status !== configured?.status) errors.push('approval does not match configured Android status');
    const destination = configured?.status === 'testing' ? configured.invitationUrl
      : configured?.status === 'public' ? configured.playStoreUrl : undefined;
    if ((value.android?.destination ?? undefined) !== destination) errors.push('approval does not match configured Android destination');
  }

  for (const locale of locales) {
    const item = value.copy?.[locale];
    if (item?.approved !== true) errors.push(`${locale} copy approval is missing`);
    if (!isDate(item?.date)) errors.push(`${locale} copy approval date is invalid`);
    if (!hasReference(item?.evidence)) errors.push(`${locale} copy evidence is missing`);
  }

  for (const section of datedSections) {
    const item = value[section];
    const ready = section === 'mailbox' ? item?.verified : item?.approved;
    if (ready !== true) errors.push(`${section} evidence is not approved`);
    if (!isDate(item?.date)) errors.push(`${section} evidence date is invalid`);
    if (!hasReference(item?.evidence)) errors.push(`${section} evidence reference is missing`);
  }
  if (value.legal?.publicIdentityComplete !== true) errors.push('public legal identity is incomplete');
  if (value.host?.canonicalOrigin !== 'https://qtoapp.de') errors.push('canonical host must equal https://qtoapp.de');
  if (value.host?.provider !== 'vercel') errors.push('host provider must equal vercel');

  const android = value.android;
  if (!android || !['unavailable', 'testing', 'public'].includes(android.status)) {
    errors.push('Android availability evidence is invalid');
  } else {
    if (!isDate(android.date)) errors.push('Android evidence date is invalid');
    if (!hasReference(android.evidence)) errors.push('Android evidence reference is missing');
    const expected = { prelaunch: 'unavailable', testing: 'testing', public: 'public' }[value.publicationState];
    if (android.status !== expected) errors.push('Android status does not match publicationState');
    if (android.status !== 'unavailable') {
      let destination;
      try { destination = new URL(android.destination); } catch { /* handled below */ }
      if (destination?.protocol !== 'https:') errors.push('Android destination must use HTTPS');
      if (destination?.username || destination?.password) errors.push('Android destination must not contain credentials');
      if (android.status === 'public' && destination?.hostname !== 'play.google.com') errors.push('public Android destination must use play.google.com');
    } else if (android.destination) {
      errors.push('unavailable Android state must not include a destination');
    }
  }
  return errors;
}
