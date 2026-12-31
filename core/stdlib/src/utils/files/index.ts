export interface FileLike {
  readonly name: string;
  readonly type: string;
  readonly size: number;
}

export type FileRejectReason = 'type' | 'size' | 'count';

export interface RejectedFile<T extends FileLike = FileLike> {
  file: T;
  reason: FileRejectReason;
}

export interface FileValidationOptions {
  accept?: string | readonly string[];
  maxSize?: number;
  maxFiles?: number;
  currentCount?: number;
}

/**
 * @name matchesAcceptToken
 * @category Utils
 * @description Tests whether a file-like object matches an HTML `accept` token
 * (extension like `.png`, MIME wildcard like `image/*`, exact MIME like `image/png`, or catch-all wildcard).
 * @since 0.0.14
 */
export function matchesAcceptToken(file: FileLike, rawToken: string): boolean {
  const token = rawToken.trim().toLowerCase();
  if (!token || token === '*/*')
    return true;
  if (token.startsWith('.'))
    return file.name.toLowerCase().endsWith(token);
  const mime = file.type.toLowerCase();
  if (token.endsWith('/*'))
    return mime.startsWith(token.slice(0, -1));
  return mime === token;
}

/**
 * @name validateFiles
 * @category Utils
 * @description Splits incoming file-like items into `accepted` and `rejected` lists
 * according to `accept` tokens, `maxSize` (bytes), and `maxFiles`.
 * @since 0.0.14
 */
export function validateFiles<T extends FileLike>(
  incoming: readonly T[],
  options: FileValidationOptions = {},
): { accepted: T[]; rejected: Array<RejectedFile<T>> } {
  const tokens: string[] = [];
  if (typeof options.accept === 'string') {
    for (const part of options.accept.split(',')) {
      const trimmed = part.trim().toLowerCase();
      if (trimmed)
        tokens.push(trimmed);
    }
  }
  else if (options.accept) {
    for (const part of options.accept) {
      const trimmed = part.trim().toLowerCase();
      if (trimmed)
        tokens.push(trimmed);
    }
  }

  const accepted: T[] = [];
  const rejected: Array<RejectedFile<T>> = [];
  const hasAccept = tokens.length > 0;
  const maxSize = options.maxSize;
  const maxFiles = options.maxFiles;
  let runningCount = options.currentCount ?? 0;

  for (let i = 0; i < incoming.length; i++) {
    const file = incoming[i]!;
    if (hasAccept) {
      let matched = false;
      for (let j = 0; j < tokens.length; j++) {
        if (matchesAcceptToken(file, tokens[j]!)) {
          matched = true;
          break;
        }
      }
      if (!matched) {
        rejected.push({ file, reason: 'type' });
        continue;
      }
    }
    if (maxSize !== undefined && file.size > maxSize) {
      rejected.push({ file, reason: 'size' });
      continue;
    }
    if (maxFiles !== undefined && runningCount >= maxFiles) {
      rejected.push({ file, reason: 'count' });
      continue;
    }
    accepted.push(file);
    runningCount += 1;
  }

  return { accepted, rejected };
}
