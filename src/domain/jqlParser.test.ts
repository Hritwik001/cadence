import { describe, expect, it } from 'vitest';
import { parseJqlQuery } from './jqlParser';

describe('jqlParser — inline JQL token & free-text query parser', () => {
  it('returns empty constraints for blank or whitespace-only queries', () => {
    expect(parseJqlQuery('')).toEqual({
      freeTextTerms: [],
      priorities: [],
      statuses: [],
      categories: [],
      assigneeTerms: [],
    });
    expect(parseJqlQuery('    ')).toEqual({
      freeTextTerms: [],
      priorities: [],
      statuses: [],
      categories: [],
      assigneeTerms: [],
    });
  });

  it('parses mixed case-insensitive JQL tokens alongside free-text terms', () => {
    const parsed = parseJqlQuery(
      'priority:p0 STATUS:in_progress category:FRONTEND memory leak',
    );

    expect(parsed.priorities).toEqual(['P0']);
    expect(parsed.statuses).toEqual(['in_progress']);
    expect(parsed.categories).toEqual(['Frontend']);
    expect(parsed.freeTextTerms).toEqual(['memory', 'leak']);
  });

  it('supports shorthand aliases, comma-separated multi-values, and status synonyms', () => {
    const parsed = parseJqlQuery('p:P0,P1 s:todo,review,closed cat:infra,security');

    expect(parsed.priorities).toEqual(['P0', 'P1']);
    expect(parsed.statuses).toEqual(['backlog', 'in_review', 'done']);
    expect(parsed.categories).toEqual(['Infra', 'Security']);
    expect(parsed.freeTextTerms).toEqual([]);
  });

  it('parses quoted multi-word assignee names, owner aliases, and assignee:me', () => {
    const quoted = parseJqlQuery('assignee:"Ananya Rao" "scroll handler"');
    expect(quoted.assigneeTerms).toEqual(['ananya rao']);
    expect(quoted.freeTextTerms).toEqual(['scroll handler']);

    const meAlias = parseJqlQuery('owner:me');
    expect(meAlias.assigneeTerms).toEqual(['ananya']);
  });

  it('gracefully falls back to free-text terms for malformed or unknown field:value tokens', () => {
    const malformed = parseJqlQuery('priority:P99 status:invalid unknown:token trailing:');

    expect(malformed.priorities).toEqual([]);
    expect(malformed.statuses).toEqual([]);
    expect(malformed.freeTextTerms).toEqual([
      'priority:p99',
      'status:invalid',
      'unknown:token',
      'trailing:',
    ]);
  });
});
