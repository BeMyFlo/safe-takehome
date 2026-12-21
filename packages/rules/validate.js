// Validates one parsed rule object. Returns a list of error strings (empty when valid).
// Kept dependency-free so any tool can reuse it. Mirrors schema/rule.schema.json.

const SEVERITIES = ['high', 'medium', 'low'];
const ECOSYSTEMS = ['npm', 'composer', 'editor', 'git', 'generic'];
const TOP_KEYS = ['id', 'title', 'severity', 'ecosystem', 'match', 'why', 'references', 'author'];
const MATCH_KEYS = ['files', 'exclude', 'json_path', 'regex', 'flags', 'path_exists', 'line_length'];

export function validateRule(rule) {
  const errors = [];
  if (!rule || typeof rule !== 'object' || Array.isArray(rule)) return ['rule must be a mapping'];

  for (const key of Object.keys(rule)) {
    if (!TOP_KEYS.includes(key)) errors.push(`unknown field "${key}"`);
  }
  if (typeof rule.id !== 'string' || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(rule.id)) {
    errors.push('id must be kebab-case, e.g. npm-postinstall-remote-fetch');
  }
  if (typeof rule.title !== 'string' || rule.title.length < 5 || rule.title.length > 100) {
    errors.push('title must be 5-100 characters');
  }
  if (!SEVERITIES.includes(rule.severity)) errors.push(`severity must be one of ${SEVERITIES.join(', ')}`);
  if (!ECOSYSTEMS.includes(rule.ecosystem)) errors.push(`ecosystem must be one of ${ECOSYSTEMS.join(', ')}`);
  if (typeof rule.why !== 'string' || rule.why.trim().length < 20) errors.push('why must explain the risk (20+ characters)');
  if (typeof rule.author !== 'string' || !/^@[A-Za-z0-9-]+$/.test(rule.author)) {
    errors.push('author must be a GitHub handle like "@octocat"');
  }
  if (rule.references !== undefined) {
    if (!Array.isArray(rule.references) || rule.references.some((r) => typeof r !== 'string' || !/^https?:\/\//.test(r))) {
      errors.push('references must be a list of URLs');
    }
  }

  const m = rule.match;
  if (!m || typeof m !== 'object' || Array.isArray(m)) {
    errors.push('match is required');
    return errors;
  }
  for (const key of Object.keys(m)) {
    if (!MATCH_KEYS.includes(key)) errors.push(`unknown match field "${key}"`);
  }
  if (!Array.isArray(m.files) || m.files.length === 0 || m.files.some((f) => typeof f !== 'string')) {
    errors.push('match.files must be a non-empty list of globs');
  }
  if (m.exclude !== undefined && (!Array.isArray(m.exclude) || m.exclude.some((f) => typeof f !== 'string'))) {
    errors.push('match.exclude must be a list of globs');
  }

  const kinds = [m.path_exists !== undefined, m.line_length !== undefined, m.regex !== undefined || m.json_path !== undefined];
  if (kinds.filter(Boolean).length !== 1) {
    errors.push('match must use exactly one of: path_exists, line_length, regex and/or json_path');
  }
  if (m.path_exists !== undefined && m.path_exists !== true) errors.push('match.path_exists must be true');
  if (m.line_length !== undefined && (!Number.isInteger(m.line_length) || m.line_length < 200)) {
    errors.push('match.line_length must be an integer >= 200');
  }
  if (m.json_path !== undefined) {
    const paths = Array.isArray(m.json_path) ? m.json_path : [m.json_path];
    if (paths.length === 0 || paths.some((p) => typeof p !== 'string' || p.length === 0)) {
      errors.push('match.json_path must be a string or list of strings');
    }
  }
  if (m.flags !== undefined && (typeof m.flags !== 'string' || !/^[imsu]*$/.test(m.flags))) {
    errors.push('match.flags may only contain i, m, s, u');
  }
  if (m.regex !== undefined) {
    if (typeof m.regex !== 'string') errors.push('match.regex must be a string');
    else {
      try {
        new RegExp(m.regex, m.flags ?? '');
      } catch (e) {
        errors.push(`match.regex is invalid: ${e.message}`);
      }
    }
  }
  return errors;
}
