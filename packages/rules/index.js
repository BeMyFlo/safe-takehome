import { readFileSync } from 'node:fs';

/** @type {import('./index.d.ts').Rule[]} */
export const rules = JSON.parse(readFileSync(new URL('./dist/rules.json', import.meta.url), 'utf8'));
export default rules;
