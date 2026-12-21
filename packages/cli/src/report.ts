import type { Finding, Rule, ScanResult } from './engine.js';

const useColor = process.stdout.isTTY && !process.env.NO_COLOR;
const c = (code: string, s: string) => (useColor ? `\x1b[${code}m${s}\x1b[0m` : s);
const LABEL = { high: c('1;31', 'HIGH  '), medium: c('1;33', 'MEDIUM'), low: c('36', 'LOW   ') };

export function toText(result: ScanResult): string {
  const { findings } = result;
  const lines: string[] = [];
  lines.push(`safe-takehome scanned ${result.filesScanned} files in ${result.root}`);
  lines.push('Nothing was executed. This is a static check: a clean result does not prove the repo is safe.');
  lines.push('');
  if (findings.length === 0) {
    lines.push(c('32', 'No known trap patterns found.'));
    return lines.join('\n');
  }
  for (const f of findings) {
    const where = f.line ? `${f.file}:${f.line}` : f.file;
    lines.push(`${LABEL[f.severity]}  ${c('1', f.title)}  ${c('2', `[${f.ruleId}]`)}`);
    lines.push(`        ${where}`);
    if (f.evidence) lines.push(`        ${c('2', f.evidence)}`);
    lines.push(`        ${f.why.replace(/\s+/g, ' ')}`);
    lines.push('');
  }
  const count = (s: string) => findings.filter((f) => f.severity === s).length;
  lines.push(`${findings.length} finding(s): ${count('high')} high, ${count('medium')} medium, ${count('low')} low.`);
  if (count('high') > 0) lines.push('Do not run install, build or open this folder in an editor that runs tasks until you have read the files above.');
  return lines.join('\n');
}

export function toJson(result: ScanResult): string {
  return JSON.stringify(result, null, 2);
}

const SARIF_LEVEL = { high: 'error', medium: 'warning', low: 'note' } as const;

export function toSarif(result: ScanResult, rules: Rule[], version: string): string {
  const used = new Set(result.findings.map((f: Finding) => f.ruleId));
  const sarif = {
    $schema: 'https://json.schemastore.org/sarif-2.1.0.json',
    version: '2.1.0',
    runs: [
      {
        tool: {
          driver: {
            name: 'safe-takehome',
            version,
            informationUri: 'https://github.com/BeMyFlo/safe-takehome',
            rules: rules
              .filter((r) => used.has(r.id))
              .map((r) => ({
                id: r.id,
                shortDescription: { text: r.title },
                fullDescription: { text: r.why.trim() },
                defaultConfiguration: { level: SARIF_LEVEL[r.severity] },
                helpUri: r.references?.[0],
              })),
          },
        },
        results: result.findings.map((f) => ({
          ruleId: f.ruleId,
          level: SARIF_LEVEL[f.severity],
          message: { text: f.evidence ? `${f.title}: ${f.evidence}` : f.title },
          locations: [
            {
              physicalLocation: {
                artifactLocation: { uri: f.file },
                ...(f.line ? { region: { startLine: f.line } } : {}),
              },
            },
          ],
        })),
      },
    ],
  };
  return JSON.stringify(sarif, null, 2);
}
