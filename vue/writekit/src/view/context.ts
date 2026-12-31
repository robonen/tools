import type { Ref, ShallowRef } from 'vue';
import { useContextFactory } from '@robonen/vue';
import type { Node, Selection } from '../model';
import type { Registry } from '../registry';
import type { Command, Dispatch, Writekit, WritekitState } from '../state';
import type { WritekitConfig } from './config';
import type { BlockElementRegistry, SelectionBridge } from './selection';

/** Combobox ARIA attributes synced from an active `WritekitSlashMenu` to `WritekitContent`. */
export interface SlashAriaState {
  readonly expanded: boolean;
  readonly controls?: string;
  readonly activeDescendant?: string;
}

/** Shared frozen inactive combobox state so closing/idle never allocates or triggers updates. */
export const INACTIVE_SLASH_ARIA: SlashAriaState = Object.freeze({ expanded: false });

/** Everything child components and the input/selection plumbing need. */
export interface WritekitContextValue {
  /** The headless controller. */
  writekit: Writekit;
  /** Reactive mirror of `writekit.state`, replaced wholesale per transaction. */
  state: ShallowRef<WritekitState>;
  /** Reactive block list — updated only when `doc.content` actually changes (not on selection-only ticks). */
  docBlocks: ShallowRef<readonly Node[]>;
  /** Reactive set of node-selected block ids, or `null` during text selections (O(1) per BlockView). */
  selectedNodeIds: ShallowRef<ReadonlySet<string> | null>;
  /** Combobox ARIA state published by `WritekitSlashMenu` for `WritekitContent`. */
  slashAria: ShallowRef<SlashAriaState>;
  registry: Registry;
  /** Reactive config view (getter-backed so dynamic `:editable` / `:dir` / `:spellcheck` updates propagate). */
  config: WritekitConfig;
  /** The single contenteditable root element (set by WritekitContent). */
  contentRoot: ShallowRef<HTMLElement | null>;
  /** Block id → its (non-editable) block-content element (text blocks only). */
  blockElements: BlockElementRegistry;
  /** Block id → the element wrapping the whole block, atoms included. */
  blockViews: BlockElementRegistry;
  /** DOM ↔ model selection mapping. */
  selection: SelectionBridge;
  /** True while an IME composition is in flight (suppresses model sync). */
  composing: Ref<boolean>;
  /** Origin (`meta('origin')`) of the most recent transaction, if any. */
  lastOrigin: Ref<string | undefined>;
  /** Armed by Mod-Shift-V: the next paste takes the text, not the markup. */
  pastePlain: Ref<boolean>;
  /** Files arrived by paste or drop; the app decides what block they become. */
  onPasteFiles: (files: File[], selection: Selection) => void;
  dispatch: Dispatch;
  /** Run a command against the current state. */
  exec: (command: Command) => boolean;
  /** Move real DOM focus + caret into a block. */
  focusBlock: (blockId: string, offset: number | 'start' | 'end') => void;
}

export const {
  inject: useWritekitContext,
  provide: provideWritekitContext,
} = useContextFactory<WritekitContextValue>('WritekitContext');
