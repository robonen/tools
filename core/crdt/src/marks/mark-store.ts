import type { OpId } from '../clock';
import { compareOpId, opIdToString } from '../clock';

/** A mark's value: `true`/attrs to apply, `null`/`false` to clear. JSON-serializable. */
export type MarkValue = boolean | string | number | null | { readonly [key: string]: MarkValue };

/**
 * A formatting span anchored to character op ids (inclusive range), tagged with
 * an op id for LWW conflict resolution — a lightweight Peritext mark.
 */
export interface MarkSpan {
  readonly id: OpId;
  readonly type: string;
  readonly value: MarkValue;
  readonly start: OpId;
  readonly end: OpId;
}

/**
 * Stores formatting spans and resolves them against a character order. For each
 * (character, mark type) the covering span with the highest op id wins, so
 * concurrent formatting converges; a `null`/`false` value clears the mark.
 */
export class MarkStore {
  private spans: MarkSpan[] = [];
  private seen = new Set<string>();

  add(span: MarkSpan): boolean {
    const key = opIdToString(span.id);
    if (this.seen.has(key))
      return false;
    this.seen.add(key);
    this.spans.push(span);
    return true;
  }

  has(id: OpId): boolean {
    return this.seen.has(opIdToString(id));
  }

  all(): readonly MarkSpan[] {
    return this.spans;
  }

  /**
   * Active marks and their winning op ids for each character, given character
   * ids in document order.
   */
  resolveDetailed(order: readonly OpId[]): Array<Map<string, { readonly value: MarkValue; readonly winner: OpId }>> {
    const out: Array<Map<string, { readonly value: MarkValue; readonly winner: OpId }>> = Array.from({ length: order.length });
    for (let i = 0; i < order.length; i++)
      out[i] = new Map();

    if (this.spans.length === 0)
      return out;

    const indexOf = new Map<string, number>();
    for (let i = 0; i < order.length; i++)
      indexOf.set(opIdToString(order[i]!), i);

    const winner: Array<Map<string, OpId>> = Array.from({ length: order.length });
    for (let i = 0; i < order.length; i++)
      winner[i] = new Map();

    for (const span of this.spans) {
      const startIndex = indexOf.get(opIdToString(span.start));
      const endIndex = indexOf.get(opIdToString(span.end));

      if (startIndex === undefined || endIndex === undefined)
        continue;

      const lo = Math.min(startIndex, endIndex);
      const hi = Math.max(startIndex, endIndex);

      for (let i = lo; i <= hi; i++) {
        const current = winner[i]!.get(span.type);
        if (current && compareOpId(span.id, current) <= 0)
          continue;

        winner[i]!.set(span.type, span.id);
        if (span.value === null || span.value === false)
          out[i]!.delete(span.type);
        else
          out[i]!.set(span.type, { value: span.value, winner: span.id });
      }
    }

    return out;
  }

  /**
   * Active marks for each character, given the character ids in document order.
   * Returns one `type → value` map per index.
   */
  resolve(order: readonly OpId[]): Array<Map<string, MarkValue>> {
    return this.resolveDetailed(order).map((cell) => {
      const map = new Map<string, MarkValue>();
      for (const [type, entry] of cell)
        map.set(type, entry.value);
      return map;
    });
  }
}
