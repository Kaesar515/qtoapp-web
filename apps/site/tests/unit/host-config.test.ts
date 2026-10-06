import { readFile } from 'node:fs/promises';
import { describe, expect, it } from 'vitest';

const config = JSON.parse(await readFile(new URL('../../vercel.json', import.meta.url), 'utf8'));

describe('Vercel static configuration', () => {
  it('uses the guarded release command and exact static output', () => {
    expect(config.buildCommand).toBe('npm run build:release && npm run check:output:release');
    expect(config.installCommand).toBe('npm ci');
    expect(config.outputDirectory).toBe('dist');
  });
  it('routes only the root in deterministic temporary order', () => {
    expect(config.redirects).toHaveLength(2);
    expect(config.redirects[0]).toMatchObject({ source: '/', destination: '/de/', permanent: false, has: [{ type: 'header', key: 'x-vercel-ip-country', value: 'DE' }] });
    expect(config.redirects[1]).toEqual({ source: '/', destination: '/en/', permanent: false });
  });
  it('sets the required restrictive response headers without premature HSTS', () => {
    const headers = Object.fromEntries(config.headers[0].headers.map(({ key, value }: any) => [key, value]));
    expect(headers['Content-Security-Policy']).toContain("frame-ancestors 'none'");
    expect(headers['Content-Security-Policy']).not.toContain('*');
    expect(headers['X-Content-Type-Options']).toBe('nosniff');
    expect(headers['Referrer-Policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['Strict-Transport-Security']).toBeUndefined();
  });
});
