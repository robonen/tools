import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useControllable, useId } from '@robonen/vue';
import { computed, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

export type PinInputType = 'text' | 'number';
export type PinInputChangeReason = 'input' | 'paste' | 'keyboard' | 'reset' | 'clear';
export type PinInputAction = 'left' | 'right' | 'first' | 'last' | 'backspace' | 'delete';

const DIGIT = /^\d$/;

export interface UsePinInputOptions {
  /** The controlled value, a character per cell; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<string[] | undefined>;
  /** The initial value while uncontrolled, and the one `form.reset()` restores. @default [] */
  defaultValue?: string[];
  /** How many cells. @default 4 */
  length?: MaybeRefOrGetter<number | undefined>;
  /** `'number'` accepts digits only and shows the numeric keyboard. @default 'text' */
  type?: MaybeRefOrGetter<PinInputType | undefined>;
  /** Hides the characters (password cells). */
  mask?: MaybeRefOrGetter<boolean | undefined>;
  /** A one-time code: the browser may autofill it, and the cells fill in order. */
  otp?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** Every cell must be filled for the form to be valid. */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** The empty cells' placeholder (hidden on the focused one). */
  placeholder?: MaybeRefOrGetter<string | undefined>;
  /** Reading direction for the arrow keys. @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** Form field name; a hidden input submits the joined code under it. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** The first cell's id, for a `<label for>`. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Extra key bindings for the cells; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<PinInputAction> | undefined>;
  onBeforeChange?: (value: string[], details: ChangeDetails<PinInputChangeReason>) => void;
  onChange?: (value: string[], details: ChangeDetails<PinInputChangeReason>) => void;
  /** A change filled the last empty cell, or changed a full code: the code, joined. */
  onComplete?: (code: string) => void;
}

/**
 * A code split into cells, one character each: one-time codes, 2FA tokens,
 * PINs. Typing fills a cell and moves on, Backspace clears and moves back,
 * a paste or an autofilled code spreads across the cells. Returns the value
 * (a character per cell, `''` for empty), the joined `code`, actions, and the
 * `root` and `hiddenInput` parts; each cell is a `usePinInputCell`.
 *
 * @example
 * const pin = usePinInput({ length: 6, type: 'number', otp: true, onComplete: verify });
 * const cell = usePinInputCell({ pin, index: 0 });
 */
export function usePinInput(options: UsePinInputOptions = {}) {
  const element = useElement<HTMLElement>();
  const firstId = useId(() => toValue(options.id), 'pin-input');

  const length = computed(() => Math.max(1, Math.trunc(toValue(options.length) ?? 4)));
  const type = computed<PinInputType>(() => toValue(options.type) ?? 'text');
  const mask = computed(() => toValue(options.mask) === true);
  const otp = computed(() => toValue(options.otp) === true);
  const disabled = computed(() => toValue(options.disabled) === true);
  const required = computed(() => toValue(options.required) === true);
  const placeholder = computed(() => toValue(options.placeholder) ?? '');
  const dir = useDirection(() => toValue(options.dir));

  /** A character per cell, exactly `length` of them. */
  const normalize = (chars: readonly string[] | undefined) =>
    Array.from({ length: length.value }, (_, i) => (chars?.[i] ?? '').slice(0, 1));

  const initial = options.defaultValue ?? [];
  const model = useControllable<string[], PinInputChangeReason>({
    value: options.modelValue,
    defaultValue: initial,
    equals: (a, b) => a.length === b.length && a.every((char, i) => char === b[i]),
    onBeforeChange: options.onBeforeChange,
    onChange: (next, details) => {
      options.onChange?.(next, details);

      if (details.reason !== 'reset' && next.every(char => char !== ''))
        options.onComplete?.(next.join(''));
    },
  });

  const value = computed(() => normalize(model.value.value));
  const code = computed(() => value.value.join(''));
  const isComplete = computed(() => value.value.every(char => char !== ''));

  /** Whether a character may go in a cell (`type: 'number'` takes digits only). */
  const accepts = (char: string) => char.length === 1 && (type.value !== 'number' || DIGIT.test(char));

  function write(next: string[], details?: ChangeInit<PinInputChangeReason>): boolean {
    if (disabled.value)
      return false;

    return model.set(next, details);
  }

  /** Puts a character in a cell (`''` clears it). Refused for a character the type does not take. */
  function setAt(index: number, char: string, details?: ChangeInit<PinInputChangeReason>): boolean {
    if (index < 0 || index >= length.value || (char !== '' && !accepts(char)))
      return false;

    const next = value.value.slice();
    next[index] = char;
    return write(next, details);
  }

  /**
   * Spreads text across the cells from `from` on, skipping characters the type
   * does not take. Returns the cell after the last one filled.
   */
  function fill(text: string, from = 0, details?: ChangeInit<PinInputChangeReason>): number {
    const next = value.value.slice();
    let index = from;

    for (const char of text) {
      if (index >= next.length)
        break;

      if (accepts(char))
        next[index++] = char;
    }

    write(next, details);
    return index;
  }

  /** Empties every cell. */
  const clear = (details?: ChangeInit<PinInputChangeReason>) => write(normalize([]), details);

  // Cells -------------------------------------------------------------------

  /** The cell elements by index, as their parts bind them. */
  const cells = new Map<number, HTMLInputElement>();

  /** Binds a cell's element to its index; `null` releases the slot if `owner` still holds it. */
  function setCell(index: number, el: HTMLInputElement | null, owner?: HTMLInputElement): void {
    if (el)
      cells.set(index, el);
    else if (cells.get(index) === owner)
      cells.delete(index);
  }

  const isOpen = (index: number) => {
    const el = cells.get(index);
    return el !== undefined && !el.disabled;
  };

  /** Focuses a cell and selects its character, so typing replaces it. */
  function focusCell(index: number): boolean {
    const el = cells.get(index);

    if (!el || el.disabled)
      return false;

    el.focus();
    el.select();
    return true;
  }

  /** The nearest enabled cell from `index` going `step` (±1), `-1` if none. */
  function nearest(index: number, step: 1 | -1): number {
    for (let i = index; i >= 0 && i < length.value; i += step) {
      if (isOpen(i))
        return i;
    }

    return -1;
  }

  /** The first empty cell, `-1` when the code is complete. */
  const firstEmpty = () => value.value.indexOf('');

  // Parts -------------------------------------------------------------------

  const root = definePart(() => ({
    role: 'group',
    dir: dir.value,
    'data-complete': isComplete.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
  }), element.setRef);

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => code.value,
    disabled: () => disabled.value,
    form: () => toValue(options.form),
    onReset: () => {
      model.set(normalize(initial), { reason: 'reset', source: 'user' });
    },
  });

  useAgentDescriptor({
    kind: 'pin-input',
    element: () => element.el.value,
    state: () => ({ value: code.value, complete: isComplete.value }),
    disabled: () => disabled.value,
    actions: {
      setValue: (text: string) => {
        const next = normalize([]);
        let index = 0;

        for (const char of String(text)) {
          if (index < next.length && accepts(char))
            next[index++] = char;
        }

        return write(next, { reason: 'input', source: 'agent' });
      },
    },
  });

  return {
    /** A character per cell, `''` for an empty one. */
    value,
    /** The cells joined. */
    code,
    isComplete,
    length,
    type,
    mask,
    otp,
    disabled,
    required,
    placeholder,
    dir,
    /** The first cell's id. */
    firstId,
    /** The root element once bound. */
    element: element.el,
    accepts,
    setAt,
    fill,
    clear,
    setCell,
    focusCell,
    nearest,
    firstEmpty,
    /** The keymap option, for the cells. */
    keymap: () => toValue(options.keymap),
    /** Whether the hidden form input should render (the field has a name). */
    hasInput: formControl.hasInput,
    parts: { root, hiddenInput: formControl.input },
  };
}

export type UsePinInputReturn = ReturnType<typeof usePinInput>;
