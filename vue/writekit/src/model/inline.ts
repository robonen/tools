import type { Mark, Marks } from './marks';
import { marksEq, normalizeMarks } from './marks';

/**
 * A run of text sharing the same marks. The chosen inline representation
 * ("marked runs") renders to per-block contenteditable as a span list and maps
 * isomorphically onto a character-sequence CRDT with formatting.
 */
export interface InlineNode {
  readonly text: string;
  readonly marks: Marks;
}

/** A block's inline content: an ordered, normalized list of runs. */
export type Inline = readonly InlineNode[];

/** Minimal edit between two inline contents, in UTF-16 character offsets. */
export interface InlineDiff {
  readonly from: number;
  readonly to: number;
  readonly content: Inline;
}

/** Total length of inline content in UTF-16 code units (DOM-offset compatible). */
export function inlineLength(inline: Inline): number {
  let length = 0;

  for (let i = 0; i < inline.length; i++)
    length += inline[i]!.text.length;

  return length;
}

/** Concatenated plain text of inline content. */
export function inlineText(inline: Inline): string {
  if (inline.length === 0)
    return '';
  if (inline.length === 1)
    return inline[0]!.text;

  let text = '';
  for (let i = 0; i < inline.length; i++)
    text += inline[i]!.text;

  return text;
}

/** Append a non-empty run, merging into the previous run when marks match. */
function pushRun(out: InlineNode[], text: string, marks: Marks): void {
  if (text.length === 0)
    return;

  const last = out[out.length - 1];
  if (last && marksEq(last.marks, marks))
    out[out.length - 1] = { text: last.text + text, marks: last.marks };
  else
    out.push({ text, marks });
}

function appendNormalized(out: InlineNode[], inline: Inline): void {
  for (let i = 0; i < inline.length; i++) {
    const run = inline[i]!;
    if (run.text.length > 0)
      pushRun(out, run.text, normalizeMarks(run.marks));
  }
}

/**
 * Canonical form: drop empty runs, merge adjacent runs with equal mark sets,
 * normalize each run's marks. Must be applied after every inline mutation so the
 * model stays diff-stable and equality stays cheap.
 */
export function normalizeInline(inline: Inline): Inline {
  const out: InlineNode[] = [];
  appendNormalized(out, inline);
  return out;
}

/** Inline slice between two character offsets `[from, to)`. */
export function sliceInline(inline: Inline, from: number, to: number): Inline {
  if (inline.length === 0)
    return [];

  const total = inlineLength(inline);
  const start = from < 0 ? Math.max(0, total + from) : Math.min(from, total);
  const end = to < 0 ? Math.max(0, total + to) : Math.min(to, total);

  if (start >= end)
    return [];

  const out: InlineNode[] = [];
  let pos = 0;

  for (let i = 0; i < inline.length && pos < end; i++) {
    const run = inline[i]!;
    const len = run.text.length;
    const runEnd = pos + len;

    if (runEnd > start) {
      const s = start > pos ? start - pos : 0;
      const e = end < runEnd ? end - pos : len;
      pushRun(out, run.text.slice(s, e), normalizeMarks(run.marks));
    }

    pos = runEnd;
  }

  return out;
}

/** Replace the character range `[from, to)` with inline `content`. */
export function replaceInline(inline: Inline, from: number, to: number, content: Inline): Inline {
  const total = inlineLength(inline);
  const start = Math.max(0, Math.min(from, total));
  const end = Math.max(start, Math.min(to, total));

  const out: InlineNode[] = [];
  let pos = 0;
  let inserted = false;

  for (let i = 0; i < inline.length; i++) {
    const run = inline[i]!;
    const len = run.text.length;
    const runEnd = pos + len;
    const marks = normalizeMarks(run.marks);

    if (runEnd <= start) {
      pushRun(out, run.text, marks);
    }
    else if (pos >= end) {
      if (!inserted) {
        appendNormalized(out, content);
        inserted = true;
      }
      pushRun(out, run.text, marks);
    }
    else {
      if (pos < start)
        pushRun(out, run.text.slice(0, start - pos), marks);
      if (!inserted) {
        appendNormalized(out, content);
        inserted = true;
      }
      if (runEnd > end)
        pushRun(out, run.text.slice(end - pos), marks);
    }

    pos = runEnd;
  }

  if (!inserted)
    appendNormalized(out, content);

  return out;
}

/** Insert `text` (carrying `marks`) at character `offset`. */
export function insertTextInline(inline: Inline, offset: number, text: string, marks: Marks): Inline {
  if (text.length === 0)
    return normalizeInline(inline);

  return replaceInline(inline, offset, offset, [{ text, marks: normalizeMarks(marks) }]);
}

/** Insert inline `content` (preserving its marks) at character `offset`. */
export function insertInline(inline: Inline, offset: number, content: Inline): Inline {
  if (content.length === 0)
    return normalizeInline(inline);

  return replaceInline(inline, offset, offset, content);
}

/** Delete the character range `[from, to)`. */
export function deleteTextInline(inline: Inline, from: number, to: number): Inline {
  if (from >= to)
    return normalizeInline(inline);

  return replaceInline(inline, from, to, []);
}

/** Add `mark` across `[from, to)`, replacing any existing mark of the same type. */
export function addMarkInline(inline: Inline, from: number, to: number, mark: Mark): Inline {
  if (from >= to)
    return normalizeInline(inline);

  const out: InlineNode[] = [];
  let pos = 0;

  for (let i = 0; i < inline.length; i++) {
    const run = inline[i]!;
    const len = run.text.length;
    const runEnd = pos + len;
    const marks = normalizeMarks(run.marks);

    if (runEnd <= from || pos >= to) {
      pushRun(out, run.text, marks);
    }
    else {
      const s = from > pos ? from - pos : 0;
      const e = to < runEnd ? to - pos : len;
      if (s > 0)
        pushRun(out, run.text.slice(0, s), marks);

      const withMark = normalizeMarks([...marks.filter(m => m.type !== mark.type), mark]);
      pushRun(out, run.text.slice(s, e), withMark);

      if (e < len)
        pushRun(out, run.text.slice(e), marks);
    }

    pos = runEnd;
  }

  return out;
}

/** Remove every mark of `markType` across `[from, to)`. */
export function removeMarkInline(inline: Inline, from: number, to: number, markType: string): Inline {
  if (from >= to)
    return normalizeInline(inline);

  const out: InlineNode[] = [];
  let pos = 0;

  for (let i = 0; i < inline.length; i++) {
    const run = inline[i]!;
    const len = run.text.length;
    const runEnd = pos + len;
    const marks = normalizeMarks(run.marks);

    if (runEnd <= from || pos >= to) {
      pushRun(out, run.text, marks);
    }
    else {
      const s = from > pos ? from - pos : 0;
      const e = to < runEnd ? to - pos : len;
      if (s > 0)
        pushRun(out, run.text.slice(0, s), marks);

      const withoutMark = marks.filter(m => m.type !== markType);
      pushRun(out, run.text.slice(s, e), withoutMark);

      if (e < len)
        pushRun(out, run.text.slice(e), marks);
    }

    pos = runEnd;
  }

  return out;
}

/**
 * Marks active at a collapsed caret `offset` — used to seed stored marks and to
 * decide toggle state. Defaults to the marks of the character before the caret.
 */
export function marksAt(inline: Inline, offset: number): Marks {
  const total = inlineLength(inline);
  if (total === 0)
    return [];

  const target = Math.min(offset > 0 ? offset - 1 : 0, total - 1);
  let pos = 0;

  for (let i = 0; i < inline.length; i++) {
    const run = inline[i]!;
    const runEnd = pos + run.text.length;
    if (run.text.length > 0 && target < runEnd)
      return normalizeMarks(run.marks);
    pos = runEnd;
  }

  return [];
}

/** Whether the whole range `[from, to)` carries a mark of `markType`. */
export function rangeHasMarkType(inline: Inline, from: number, to: number, markType: string): boolean {
  if (from >= to)
    return false;

  let pos = 0;

  for (let i = 0; i < inline.length && pos < to; i++) {
    const run = inline[i]!;
    const runEnd = pos + run.text.length;

    if (run.text.length > 0 && runEnd > from) {
      let has = false;
      for (let m = 0; m < run.marks.length; m++) {
        if (run.marks[m]!.type === markType) {
          has = true;
          break;
        }
      }
      if (!has)
        return false;
    }

    pos = runEnd;
  }

  return true;
}

/** Structural equality of two inline contents (same runs, same marks). */
export function inlineEq(a: Inline, b: Inline): boolean {
  if (a === b)
    return true;
  if (a.length !== b.length)
    return false;

  for (let i = 0; i < a.length; i++) {
    if (a[i]!.text !== b[i]!.text || !marksEq(a[i]!.marks, b[i]!.marks))
      return false;
  }

  return true;
}

/**
 * Compute the minimal `{ from, to, content }` edit transforming `prev` into `next`
 * by trimming matching marked prefixes and suffixes. Returns `null` when equal.
 */
export function diffInline(prev: Inline, next: Inline): InlineDiff | null {
  if (inlineEq(prev, next))
    return null;

  const prevLen = inlineLength(prev);
  const nextLen = inlineLength(next);

  // Common marked prefix
  let prefix = 0;
  let pi = 0;
  let po = 0;
  let ni = 0;
  let no = 0;

  while (pi < prev.length && ni < next.length) {
    const pRun = prev[pi]!;
    const nRun = next[ni]!;
    if (pRun.text.length === 0) {
      pi++;
      continue;
    }
    if (nRun.text.length === 0) {
      ni++;
      continue;
    }
    if (!marksEq(pRun.marks, nRun.marks))
      break;

    const pText = pRun.text;
    const nText = nRun.text;
    const step = Math.min(pText.length - po, nText.length - no);
    let matched = 0;
    while (matched < step && pText.charCodeAt(po + matched) === nText.charCodeAt(no + matched))
      matched++;

    prefix += matched;
    po += matched;
    no += matched;

    if (matched < step)
      break;
    if (po === pText.length) {
      pi++;
      po = 0;
    }
    if (no === nText.length) {
      ni++;
      no = 0;
    }
  }

  // Common marked suffix (bounded so it never overlaps `prefix`)
  const maxSuffix = Math.min(prevLen - prefix, nextLen - prefix);
  let suffix = 0;
  let pbi = prev.length - 1;
  let pbo = pbi >= 0 ? prev[pbi]!.text.length : 0;
  let nbi = next.length - 1;
  let nbo = nbi >= 0 ? next[nbi]!.text.length : 0;

  while (suffix < maxSuffix && pbi >= 0 && nbi >= 0) {
    const pRun = prev[pbi]!;
    const nRun = next[nbi]!;
    if (pbo === 0) {
      pbi--;
      pbo = pbi >= 0 ? prev[pbi]!.text.length : 0;
      continue;
    }
    if (nbo === 0) {
      nbi--;
      nbo = nbi >= 0 ? next[nbi]!.text.length : 0;
      continue;
    }
    if (!marksEq(pRun.marks, nRun.marks))
      break;

    const pText = pRun.text;
    const nText = nRun.text;
    const step = Math.min(pbo, nbo, maxSuffix - suffix);
    let matched = 0;
    while (matched < step && pText.charCodeAt(pbo - 1 - matched) === nText.charCodeAt(nbo - 1 - matched))
      matched++;

    suffix += matched;
    pbo -= matched;
    nbo -= matched;

    if (matched < step)
      break;
    if (pbo === 0) {
      pbi--;
      pbo = pbi >= 0 ? prev[pbi]!.text.length : 0;
    }
    if (nbo === 0) {
      nbi--;
      nbo = nbi >= 0 ? next[nbi]!.text.length : 0;
    }
  }

  return {
    from: prefix,
    to: prevLen - suffix,
    content: sliceInline(next, prefix, nextLen - suffix),
  };
}
