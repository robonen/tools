import type { Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { PinInputAction, UsePinInputReturn } from './usePinInput';
import { useKeymap } from '@robonen/vue';
import { computed, shallowRef, toValue } from 'vue';
import { definePart } from '../../../core/parts';

const DEFAULT_KEYMAP: Keymap<PinInputAction> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Home: 'first',
  End: 'last',
  Backspace: 'backspace',
  Delete: 'delete',
};

/** What a cell needs from its pin input (`usePinInput`). */
export type PinInputMembership = Pick<UsePinInputReturn, 'value' | 'length' | 'type' | 'mask' | 'otp' | 'disabled' | 'required' | 'placeholder' | 'dir' | 'firstId' | 'isComplete'
  | 'accepts' | 'setAt' | 'fill' | 'setCell' | 'focusCell' | 'nearest' | 'firstEmpty' | 'keymap'>;

export interface UsePinInputCellOptions {
  /** The pin input it belongs to (`usePinInput`). */
  pin: PinInputMembership;
  /** Its position, from `0`. */
  index: MaybeRefOrGetter<number>;
  /** Disables this cell alone; the arrow keys skip it. */
  disabled?: MaybeRefOrGetter<boolean | undefined>;
}

/**
 * One cell of a pin input: an `<input>` holding one character. Typing fills
 * it and moves to the next cell; Backspace clears it, or the previous one
 * when empty; arrows (by reading direction), Home and End move between
 * enabled cells; a paste or an autofilled code spreads from here on. With
 * `otp`, focus goes to the first empty cell, so a code is entered in order.
 * Named "Character n of m" ("Digit" for numbers) unless given an `aria-label`.
 *
 * @example
 * const { parts: { input } } = usePinInputCell({ pin, index: 0 });
 * // <input v-bind="input" :ref="input.ref">
 */
export function usePinInputCell(options: UsePinInputCellOptions) {
  const { pin } = options;
  const index = computed(() => toValue(options.index));
  const char = computed(() => pin.value.value[index.value] ?? '');
  const disabled = computed(() => pin.disabled.value || toValue(options.disabled) === true);
  const focused = shallowRef(false);
  let registered: [index: number, el: HTMLInputElement] | undefined;

  const { resolve } = useKeymap<PinInputAction>(DEFAULT_KEYMAP, pin.keymap);

  /** Focuses the next enabled cell after `from`, or the last enabled one. */
  const advance = (from: number) => {
    const next = pin.nearest(Math.min(from, pin.length.value - 1), 1);
    pin.focusCell(next === -1 ? pin.nearest(pin.length.value - 1, -1) : next);
  };

  const input = definePart(() => {
    const i = index.value;
    const numeric = pin.type.value === 'number';

    return {
      id: i === 0 ? pin.firstId.value : undefined,
      type: pin.mask.value ? 'password' : 'text',
      inputmode: numeric ? 'numeric' : 'text',
      pattern: numeric ? '[0-9]*' : undefined,
      autocomplete: pin.otp.value ? 'one-time-code' : 'off',
      autocapitalize: 'none',
      autocorrect: 'off',
      spellcheck: 'false',
      'aria-label': `${numeric ? 'Digit' : 'Character'} ${i + 1} of ${pin.length.value}`,
      value: char.value,
      placeholder: focused.value && char.value === '' ? undefined : (pin.placeholder.value || undefined),
      disabled: disabled.value || undefined,
      required: pin.required.value || undefined,
      'data-index': i,
      'data-filled': char.value === '' ? undefined : '',
      'data-complete': pin.isComplete.value ? '' : undefined,
      'data-disabled': disabled.value ? '' : undefined,
      onInput: (event: Event) => {
        const target = event.target as HTMLInputElement;
        const raw = target.value;
        const old = char.value;

        // One character added next to the old one: the caret was before or after it.
        if (old !== '' && raw.length === 2 && (raw.startsWith(old) || raw.endsWith(old))) {
          const typed = raw.startsWith(old) ? raw[1]! : raw[0]!;

          if (pin.setAt(i, typed, { reason: 'input', source: 'user', event }))
            advance(i + 1);
        }
        // Several characters at once: an autofilled code, or a paste the browser let through.
        else if (raw.length > 1) {
          advance(pin.fill(raw, i, { reason: 'input', source: 'user', event }));
        }
        else if (pin.setAt(i, raw, { reason: 'input', source: 'user', event }) && raw !== '') {
          advance(i + 1);
        }

        // The cell shows the stored character, even when the typed one was refused.
        target.value = pin.value.value[i] ?? '';
      },
      onPaste: (event: ClipboardEvent) => {
        const text = event.clipboardData?.getData('text') ?? '';

        if (text === '')
          return;

        event.preventDefault();
        advance(pin.fill(text.trim(), i, { reason: 'paste', source: 'user', event }));
      },
      onKeydown: (event: KeyboardEvent) => {
        const action = resolve(event);

        if (!action)
          return;

        const details = { reason: 'keyboard', source: 'user', event } as const;
        const rtl = pin.dir.value === 'rtl';

        switch (action) {
          case 'backspace':
            event.preventDefault();

            if (char.value !== '') {
              pin.setAt(i, '', details);
            }
            else {
              const previous = pin.nearest(i - 1, -1);

              if (previous !== -1) {
                pin.focusCell(previous);
                pin.setAt(previous, '', details);
              }
            }
            break;
          case 'delete':
            event.preventDefault();
            pin.setAt(i, '', details);
            break;
          case 'left':
          case 'right': {
            event.preventDefault();
            const step = (action === 'right') !== rtl ? 1 : -1;
            const target = pin.nearest(i + step, step);

            if (target !== -1)
              pin.focusCell(target);
            break;
          }
          case 'first':
          case 'last':
            event.preventDefault();
            pin.focusCell(action === 'first' ? pin.nearest(0, 1) : pin.nearest(pin.length.value - 1, -1));
            break;
        }
      },
      onFocus: (event: FocusEvent) => {
        // A one-time code is entered in order: start at the first empty cell.
        const empty = pin.otp.value ? pin.firstEmpty() : -1;

        if (empty !== -1 && empty < i && pin.focusCell(empty))
          return;

        focused.value = true;
        (event.target as HTMLInputElement).select();
      },
      onBlur: () => {
        focused.value = false;
      },
    };
  }, (el) => {
    // Leaves its old slot first: the index may have changed since.
    if (registered)
      pin.setCell(registered[0], null, registered[1]);

    registered = el ? [index.value, el as HTMLInputElement] : undefined;

    if (registered)
      pin.setCell(...registered);
  });

  return {
    /** The cell's character, `''` when empty. */
    char,
    disabled,
    focused,
    parts: { input },
  };
}

export type UsePinInputCellReturn = ReturnType<typeof usePinInputCell>;
