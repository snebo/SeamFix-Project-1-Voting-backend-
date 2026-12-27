const SECRET_KEY = /pass|token|secret|authorization/i;

/** Copies a request or response body with credentials blanked, so they never reach the log table. */
export function redact<T>(value: T): T {
  if (Array.isArray(value))
    return value.map((item: unknown) => redact(item)) as T;
  if (value === null || typeof value !== 'object') return value;
  if (value instanceof Date) return value;

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => [
      key,
      SECRET_KEY.test(key) ? '[redacted]' : redact(item as unknown),
    ]),
  ) as T;
}
