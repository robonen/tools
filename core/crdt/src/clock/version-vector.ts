import type { OpId, SiteId } from './id';

export type ClockGapInterval = readonly [lo: number, hi: number];

export type VersionVectorStateSnapshot =
  | Record<SiteId, number>
  | {
    readonly $clocks: Record<SiteId, number>;
    readonly $gaps: Record<SiteId, ClockGapInterval[]>;
  };

/**
 * Tracks seen clocks per site, supporting both contiguous high-watermark
 * observation ({@link observe}) and gap-aware out-of-order / Lamport-jump
 * observation ({@link observeSparse}) so out-of-order ops below `maxClock`
 * are never falsely treated as already seen during delta sync.
 */
export class VersionVector {
  private readonly clocks = new Map<SiteId, number>();
  private readonly gaps = new Map<SiteId, Array<[number, number]>>();

  /**
   * Record a contiguous watermark up to `id.clock` (used for causal cuts /
   * dense watermarks where every clock `<= id.clock` is covered).
   */
  observe(id: OpId): void {
    const prev = this.get(id.site);
    if (id.clock > prev)
      this.clocks.set(id.site, id.clock);
    const siteGaps = this.gaps.get(id.site);
    if (siteGaps)
      this.clearUpTo(id.site, siteGaps, id.clock);
  }

  /**
   * Record an exact op `id` without assuming clocks `(prevMax, id.clock)` have
   * been seen. Any skipped range is tracked as a compact `[lo, hi]` gap interval
   * until filled by out-of-order arrivals.
   */
  observeSparse(id: OpId): void {
    if (id.clock <= 0)
      return;

    const prev = this.get(id.site);
    if (id.clock > prev) {
      if (id.clock > prev + 1) {
        let siteGaps = this.gaps.get(id.site);
        if (!siteGaps) {
          siteGaps = [];
          this.gaps.set(id.site, siteGaps);
        }
        const last = siteGaps[siteGaps.length - 1];
        if (last && last[1] + 1 === prev + 1)
          last[1] = id.clock - 1;
        else
          siteGaps.push([prev + 1, id.clock - 1]);
      }
      this.clocks.set(id.site, id.clock);
      return;
    }

    if (id.clock === prev)
      return;

    const siteGaps = this.gaps.get(id.site);
    if (!siteGaps)
      return;

    for (let i = 0; i < siteGaps.length; i++) {
      const [lo, hi] = siteGaps[i]!;
      if (id.clock < lo)
        break;
      if (id.clock > hi)
        continue;

      if (lo === hi)
        siteGaps.splice(i, 1);
      else if (id.clock === lo)
        siteGaps[i]![0] = lo + 1;
      else if (id.clock === hi)
        siteGaps[i]![1] = hi - 1;
      else
        siteGaps.splice(i, 1, [lo, id.clock - 1], [id.clock + 1, hi]);

      if (siteGaps.length === 0)
        this.gaps.delete(id.site);
      break;
    }
  }

  private clearUpTo(site: SiteId, siteGaps: Array<[number, number]>, clock: number): void {
    while (siteGaps.length > 0) {
      const first = siteGaps[0]!;
      if (first[1] <= clock) {
        siteGaps.shift();
      }
      else {
        if (first[0] <= clock)
          first[0] = clock + 1;
        break;
      }
    }
    if (siteGaps.length === 0)
      this.gaps.delete(site);
  }

  /** Highest clock seen for a site (0 if none). */
  get(site: SiteId): number {
    return this.clocks.get(site) ?? 0;
  }

  /** Whether an op id has already been seen. */
  has(id: OpId): boolean {
    const max = this.get(id.site);
    if (id.clock <= 0 || id.clock > max)
      return false;

    const siteGaps = this.gaps.get(id.site);
    if (!siteGaps || siteGaps.length === 0)
      return true;

    // Binary search over sorted disjoint [lo, hi] intervals.
    let left = 0;
    let right = siteGaps.length - 1;
    while (left <= right) {
      const mid = (left + right) >>> 1;
      const [lo, hi] = siteGaps[mid]!;
      if (id.clock < lo)
        right = mid - 1;
      else if (id.clock > hi)
        left = mid + 1;
      else
        return false;
    }
    return true;
  }

  /** Plain-object high-watermark snapshot. */
  toJSON(): Record<SiteId, number> {
    return Object.fromEntries(this.clocks);
  }

  static fromJSON(snapshot: Record<SiteId, number>): VersionVector {
    const vv = new VersionVector();
    for (const site in snapshot)
      vv.clocks.set(site, snapshot[site]!);
    return vv;
  }

  /** Gap-preserving snapshot for state-vector sync handshakes. */
  toStateSnapshot(): VersionVectorStateSnapshot {
    if (this.gaps.size === 0)
      return this.toJSON();

    const serializedGaps: Record<SiteId, ClockGapInterval[]> = {};
    for (const [site, ranges] of this.gaps) {
      if (ranges.length > 0)
        serializedGaps[site] = ranges.map(([lo, hi]) => [lo, hi] as const);
    }
    if (Object.keys(serializedGaps).length === 0)
      return this.toJSON();

    return {
      $clocks: this.toJSON(),
      $gaps: serializedGaps,
    };
  }

  static fromStateSnapshot(snapshot: VersionVectorStateSnapshot): VersionVector {
    if ('$clocks' in snapshot && '$gaps' in snapshot && typeof snapshot.$clocks === 'object' && snapshot.$clocks !== null) {
      const vv = VersionVector.fromJSON(snapshot.$clocks);
      const rawGaps = snapshot.$gaps as Record<SiteId, ClockGapInterval[]>;
      for (const site in rawGaps) {
        const list = rawGaps[site];
        if (Array.isArray(list) && list.length > 0)
          vv.gaps.set(site, list.map(([lo, hi]) => [lo, hi]));
      }
      return vv;
    }
    return VersionVector.fromJSON(snapshot as Record<SiteId, number>);
  }

  clone(): VersionVector {
    return VersionVector.fromStateSnapshot(this.toStateSnapshot());
  }
}
