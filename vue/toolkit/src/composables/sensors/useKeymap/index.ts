import { isMac } from '@robonen/platform/browsers';
import { computed, toValue } from 'vue';
import type { ComputedRef, MaybeRefOrGetter } from 'vue';

/**
 * A key combination, like `'ArrowDown'`, `'Shift+Tab'`, `'Mod+a'` or `'Ctrl+Alt+Delete'`.
 * Modifiers: `Ctrl`, `Alt`, `Shift`, `Meta`, and `Mod` (Meta on Apple platforms, Ctrl elsewhere).
 * Key names follow `KeyboardEvent.key`; `Space` and `Esc` are accepted as aliases. Case does not matter.
 */
export type KeyCombo = string;

/**
 * Maps key combinations to actions. `null` turns a combination off, which is how
 * an override removes a default binding.
 */
export type Keymap<Action extends string = string> = Partial<Record<KeyCombo, Action | null>>;

export interface UseKeymapOptions {
  /**
   * What `Mod` stands for.
   *
   * @default 'meta' on Apple platforms, 'ctrl' elsewhere
   */
  mod?: 'meta' | 'ctrl';
}

export interface UseKeymapReturn<Action extends string> {
  /** The merged keymap, normalized. */
  keymap: ComputedRef<ReadonlyMap<string, Action>>;
  /** The action bound to a keyboard event, or `undefined`. Ignores events during IME composition. */
  resolve: (event: KeyboardEvent) => Action | undefined;
}

const KEY_ALIASES: Record<string, string> = {
  ' ': 'space',
  spacebar: 'space',
  esc: 'escape',
  up: 'arrowup',
  down: 'arrowdown',
  left: 'arrowleft',
  right: 'arrowright',
};

const MODIFIERS = ['alt', 'ctrl', 'meta', 'shift'] as const;
type Modifier = typeof MODIFIERS[number];

const MODIFIER_ALIASES: Record<string, Modifier | 'mod'> = {
  alt: 'alt',
  option: 'alt',
  ctrl: 'ctrl',
  control: 'ctrl',
  meta: 'meta',
  cmd: 'meta',
  command: 'meta',
  shift: 'shift',
  mod: 'mod',
};

function normalizeKey(key: string): string {
  const lower = key.toLowerCase();
  return KEY_ALIASES[lower] ?? lower;
}

function toCanonical(modifiers: ReadonlySet<Modifier>, key: string): string {
  let out = '';

  for (const modifier of MODIFIERS) {
    if (modifiers.has(modifier))
      out += `${modifier}+`;
  }

  return out + key;
}

/**
 * Normalizes a key combination to a canonical string (`'ctrl+shift+z'`), so
 * spellings like `'Shift+Ctrl+Z'` and `'control+shift+z'` compare equal.
 *
 * @param {KeyCombo} combo The combination to normalize
 * @param {'meta' | 'ctrl'} mod What `Mod` stands for
 * @returns {string} The canonical form
 *
 * @since 0.2.4
 */
export function normalizeKeyCombo(combo: KeyCombo, mod: 'meta' | 'ctrl'): string {
  // `+` itself is a valid key: `'Shift++'` and `'+'`.
  const parts = combo === '+' ? ['+'] : combo.endsWith('++') ? [...combo.slice(0, -2).split('+'), '+'] : combo.split('+');
  const modifiers = new Set<Modifier>();
  let key = '';

  for (const part of parts) {
    const alias = MODIFIER_ALIASES[part.trim().toLowerCase()];

    if (alias && part !== parts.at(-1))
      modifiers.add(alias === 'mod' ? mod : alias);
    else
      key = normalizeKey(part.trim() === '' && part.length > 0 ? ' ' : part.trim());
  }

  return toCanonical(modifiers, key);
}

/**
 * The canonical combination of a keyboard event.
 *
 * @param {KeyboardEvent} event The event
 * @param {boolean} [withShift=true] Whether to include Shift
 * @returns {string} The canonical form, comparable with `normalizeKeyCombo`
 *
 * @since 0.2.4
 */
export function keyComboOf(event: KeyboardEvent, withShift = true): string {
  const modifiers = new Set<Modifier>();

  if (event.altKey)
    modifiers.add('alt');
  if (event.ctrlKey)
    modifiers.add('ctrl');
  if (event.metaKey)
    modifiers.add('meta');
  if (withShift && event.shiftKey)
    modifiers.add('shift');

  return toCanonical(modifiers, normalizeKey(event.key));
}

/**
 * @name useKeymap
 * @category Sensors
 * @description Resolves keyboard events to actions through a keymap: defaults
 * merged with overrides, where `null` removes a binding. Modifiers must match
 * exactly, except that Shift is ignored for printable characters unless the
 * combination names it (so `'?'` matches with or without Shift). Events fired
 * during IME composition never match.
 *
 * @param {Keymap<Action>} defaults The default bindings
 * @param {MaybeRefOrGetter<Keymap<Action> | undefined>} [overrides] Bindings that replace or remove defaults
 * @param {UseKeymapOptions} [options] What `Mod` stands for
 * @returns {UseKeymapReturn<Action>} The merged keymap and a resolver
 *
 * @example
 * const { resolve } = useKeymap(
 *   { ArrowDown: 'next', ArrowUp: 'prev', Home: 'first', End: 'last' },
 *   () => props.keymap,
 * );
 * const onKeydown = (event: KeyboardEvent) => {
 *   const action = resolve(event);
 *   if (action) { event.preventDefault(); run(action); }
 * };
 *
 * @since 0.2.4
 */
export function useKeymap<Action extends string>(
  defaults: Keymap<Action>,
  overrides?: MaybeRefOrGetter<Keymap<Action> | undefined>,
  options: UseKeymapOptions = {},
): UseKeymapReturn<Action> {
  const mod = options.mod ?? (isMac() ? 'meta' : 'ctrl');

  const keymap = computed(() => {
    const map = new Map<string, Action>();
    const apply = (source: Keymap<Action> | undefined) => {
      if (!source)
        return;

      for (const combo in source) {
        const action = source[combo];
        const key = normalizeKeyCombo(combo, mod);

        if (action === null || action === undefined)
          map.delete(key);
        else
          map.set(key, action);
      }
    };

    apply(defaults);
    apply(toValue(overrides));

    return map as ReadonlyMap<string, Action>;
  });

  const resolve = (event: KeyboardEvent): Action | undefined => {
    if (event.isComposing)
      return undefined;

    const map = keymap.value;
    const exact = map.get(keyComboOf(event));

    if (exact !== undefined || !event.shiftKey || [...event.key].length !== 1)
      return exact;

    // Printable characters: Shift is part of the character itself.
    return map.get(keyComboOf(event, false));
  };

  return { keymap, resolve };
}
