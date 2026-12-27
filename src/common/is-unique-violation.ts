import { QueryFailedError } from 'typeorm';

/** Postgres error 23505: a unique constraint was hit. */
export function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof QueryFailedError &&
    (error.driverError as { code?: string }).code === '23505'
  );
}
