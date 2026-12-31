import type { OpId } from '../clock';
import { VersionVector, opIdToString } from '../clock';

/** Anything carrying an op id can live in the log. */
export interface HasOpId {
  readonly id: OpId;
}

/**
 * An append-only log of operations with exact `OpId` deduplication and a
 * gap-aware version vector for delta computation across out-of-order networks.
 */
export class OpLog<Op extends HasOpId> {
  private readonly ops: Op[] = [];
  private readonly seen = new Set<string>();
  private readonly vv = new VersionVector();

  /** Append an op unless already seen. Returns `true` if appended. */
  append(op: Op): boolean {
    const key = opIdToString(op.id);
    if (this.seen.has(key))
      return false;

    this.seen.add(key);
    this.ops.push(op);
    this.vv.observeSparse(op.id);
    return true;
  }

  has(id: OpId): boolean {
    return this.seen.has(opIdToString(id));
  }

  get version(): VersionVector {
    return this.vv;
  }

  all(): readonly Op[] {
    return this.ops;
  }

  /** Ops a remote replica (described by its version vector) hasn't seen. */
  delta(remote: VersionVector): Op[] {
    return this.ops.filter(op => !remote.has(op.id));
  }
}
