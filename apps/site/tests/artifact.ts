import { expect, type APIRequestContext } from '@playwright/test';
import type { AndroidAvailability } from '../src/config/site';

export async function artifactState(request: APIRequestContext): Promise<{ mode: 'draft' | 'production'; androidAvailability: AndroidAvailability }> {
  const response = await request.get('/build-metadata.json');
  expect(response.ok()).toBe(true);
  const metadata = await response.json();
  expect(metadata.schemaVersion).toBe(1);
  expect(['draft', 'production']).toContain(metadata.mode);
  expect(['unavailable', 'testing', 'public']).toContain(metadata.androidAvailability?.status);
  expect(metadata.reviewedContentSha256).toMatch(/^[a-f0-9]{64}$/);
  return metadata;
}
