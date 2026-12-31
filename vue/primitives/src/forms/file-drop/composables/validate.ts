import type { FileRejectReason, FileValidationOptions, RejectedFile as StdlibRejectedFile } from '@robonen/stdlib';
import { matchesAcceptToken, validateFiles } from '@robonen/stdlib';

export type { FileRejectReason, FileValidationOptions };
export type RejectedFile = StdlibRejectedFile<File>;
export { matchesAcceptToken };

/**
 * Splits incoming `File` objects into `accepted` and `rejected` lists according to
 * `accept` (MIME/extension tokens), `maxSize` (bytes), and `maxFiles`.
 */
export function validateDroppedFiles(
  incoming: readonly File[],
  options: FileValidationOptions,
): { accepted: File[]; rejected: RejectedFile[] } {
  return validateFiles(incoming, options);
}
