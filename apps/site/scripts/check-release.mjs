import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { validatePublicationEvidence } from './publication-evidence.mjs';
import { siteConfig } from '../src/config/site-config.mjs';
import { reviewedContentSha256 } from './reviewed-content.mjs';

const evidencePath = process.env.QTO_PUBLICATION_EVIDENCE?.trim();
if (!evidencePath) {
  console.error('Production build blocked: QTO_PUBLICATION_EVIDENCE must name an approved evidence JSON file.');
  process.exit(1);
}

let evidence;
try {
  evidence = JSON.parse(await readFile(resolve(evidencePath), 'utf8'));
} catch {
  console.error('Production build blocked: publication evidence could not be read as JSON.');
  process.exit(1);
}

const errors = validatePublicationEvidence(evidence, {
  ...siteConfig, reviewedContentSha256: await reviewedContentSha256(),
});
if (errors.length > 0) {
  console.error(`Production build blocked: publication evidence is incomplete:\n- ${errors.join('\n- ')}`);
  process.exit(1);
}

console.log('Publication evidence passed the complete pre-build guard.');
