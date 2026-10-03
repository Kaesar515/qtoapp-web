import type { APIRoute } from 'astro';
import { siteConfig } from '../config/site';

export const prerender = true;

export const GET: APIRoute = () => {
  const production = import.meta.env.PUBLIC_RELEASE_MODE === 'production';
  const body = production
    ? `User-agent: *\nAllow: /\nSitemap: ${siteConfig.canonicalOrigin}/sitemap.xml\n`
    : 'User-agent: *\nDisallow: /\n';
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
