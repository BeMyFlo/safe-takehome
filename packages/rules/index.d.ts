export type Severity = 'high' | 'medium' | 'low';
export type Ecosystem = 'npm' | 'composer' | 'editor' | 'git' | 'generic';

export interface RuleMatch {
  /** Glob patterns relative to the repo root. Dotfiles are matched. */
  files: string[];
  /** Glob patterns to skip, e.g. `**\/*.min.js`. */
  exclude?: string[];
  /** Dot path into a JSON file; '*' matches any key. */
  json_path?: string | string[];
  /** JavaScript regular expression. */
  regex?: string;
  /** Regex flags (i, m, s, u). */
  flags?: string;
  /** Fire for every file matching `files`. */
  path_exists?: true;
  /** Fire for lines at least this long. */
  line_length?: number;
}

export interface Rule {
  id: string;
  title: string;
  severity: Severity;
  ecosystem: Ecosystem;
  match: RuleMatch;
  why: string;
  references?: string[];
  author: string;
}

export declare const rules: Rule[];
export default rules;
