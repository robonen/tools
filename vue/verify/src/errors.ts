/**
 * Structured error thrown by `@robonen/vue-verify` assertion and model-checking
 * primitives. Framework-agnostic (works in Vitest, Node test runner, Playwright,
 * and browser harnesses without pulling in a test runner dependency).
 */
export class VerificationError extends Error {
  readonly code: string;
  readonly details?: Record<string, unknown>;

  constructor(code: string, message: string, details?: Record<string, unknown>) {
    super(message);
    this.name = 'VerificationError';
    this.code = code;
    this.details = details;
  }
}

export function fail(code: string, message: string, details?: Record<string, unknown>): never {
  throw new VerificationError(code, message, details);
}
