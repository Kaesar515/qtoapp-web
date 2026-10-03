import type { AndroidAvailability } from '../config/site';

export interface DownloadCopy {
  unavailable: { label: string; status: string };
  testing: { label: string; status: string };
  public: { label: string; status: string };
}

export interface AndroidAction {
  label: string;
  status: string;
  href: string;
  external: boolean;
}

function safeHttps(value: string): URL | undefined {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' && !url.username && !url.password ? url : undefined;
  } catch {
    return undefined;
  }
}

export function resolveAndroidAction(
  availability: AndroidAvailability,
  copy: DownloadCopy,
  supportPath: string,
): AndroidAction {
  if (availability.status === 'unavailable') {
    return { ...copy.unavailable, href: supportPath, external: false };
  }

  const destination = availability.status === 'testing'
    ? availability.invitationUrl
    : availability.playStoreUrl;
  const url = safeHttps(destination);
  if (!url) throw new Error('Android destination must use HTTPS.');
  if (availability.status === 'public' && url.hostname !== 'play.google.com') {
    throw new Error('Public Android destination must use play.google.com.');
  }

  return {
    ...(availability.status === 'testing' ? copy.testing : copy.public),
    href: url.toString(),
    external: true,
  };
}
