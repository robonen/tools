import type { ComputedRef } from 'vue';
import { useContextFactory } from '@robonen/vue';
import type { Node } from '../../../model';
import type { UseBlockDragReturn } from '../../dnd';

/** What the gutter's children (handle, inserter, anything custom) work against. */
export interface BlockGutterContextValue {
  /** The block the gutter currently sits beside. */
  readonly block: ComputedRef<Node | null>;
  readonly drag: UseBlockDragReturn;
  /** Keep the gutter in place while a child's popup (handle menu or block picker) is open. */
  readonly pin: (pinned: boolean, owner?: symbol) => void;
  readonly hide: () => void;
}

export const {
  inject: useBlockGutterContext,
  provide: provideBlockGutterContext,
} = useContextFactory<BlockGutterContextValue>('WritekitBlockGutter');
