import type { core } from 'zod/mini';

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

/** Accepts either a parsed value or a JSON string (as found in HTML attributes). */
export function decodeJsonInput(input: unknown): ParseResult<unknown> {
  if (typeof input !== 'string') return { ok: true, value: input };
  const trimmed = input.trim();
  if (trimmed === '') return { ok: true, value: [] };
  try {
    return { ok: true, value: JSON.parse(trimmed) };
  } catch {
    return { ok: false, error: 'is not valid JSON' };
  }
}

export function formatIssues(issues: readonly core.$ZodIssue[]): string {
  return issues
    .slice(0, 3)
    .map((issue) => {
      const path = issue.path.length ? issue.path.join('.') : '(root)';
      return `${path}: ${issue.message}`;
    })
    .join('; ');
}
