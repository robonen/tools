import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { InputHTMLAttributes, MaybeRefOrGetter, Ref } from 'vue';
import { isEqual } from '@robonen/stdlib';
import { useControllable, useEventListener, useId, useKeymap } from '@robonen/vue';
import { computed, isReadonly, isRef, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

/** A tag: text, a number, or an object (then `convertValue` makes one from text). */
export type TagValue = string | number | Record<string, unknown>;
export type TagsInputChangeReason = 'add' | 'paste' | 'remove' | 'clear' | 'reset';
export type TagsInputInvalidReason = 'duplicate' | 'max';
export type TagsInputAction = 'add' | 'removeBackward' | 'removeForward' | 'left' | 'right' | 'first' | 'last' | 'deselect';

const DEFAULT_KEYMAP: Keymap<TagsInputAction> = {
  Enter: 'add',
  Backspace: 'removeBackward',
  Delete: 'removeForward',
  ArrowLeft: 'left',
  ArrowRight: 'right',
  Home: 'first',
  End: 'last',
  Escape: 'deselect',
};

const MODIFIERS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock']);

export interface UseTagsInputOptions<T extends TagValue = string> {
  /** The controlled tags; a writable ref is written back. `null` counts as none, `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<T[] | null | undefined>;
  /** The initial tags while uncontrolled, and the ones `form.reset()` restores. @default [] */
  defaultValue?: T[];
  /** What splits typed or pasted text into tags. @default ',' */
  delimiter?: MaybeRefOrGetter<string | RegExp | undefined>;
  /** A paste becomes tags (split by `delimiter`). */
  addOnPaste?: MaybeRefOrGetter<boolean | undefined>;
  /** Tab adds the typed text (and stays in the field). */
  addOnTab?: MaybeRefOrGetter<boolean | undefined>;
  /** Leaving the field adds the typed text (not when focus goes into the popup the input controls). */
  addOnBlur?: MaybeRefOrGetter<boolean | undefined>;
  /** Allows the same tag twice. */
  duplicate?: MaybeRefOrGetter<boolean | undefined>;
  /** At most this many tags; `0`: no limit. @default 0 */
  max?: MaybeRefOrGetter<number | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  /** No tags make the form invalid. */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** The input's id, for a `<label for>`. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Form field name; a hidden input per tag submits it under the name. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Makes a tag from typed text. Needed for object tags. @default the text */
  convertValue?: (text: string) => T;
  /** A tag's text. @default `String(tag)` */
  displayValue?: (tag: T) => string;
  /** Extra key bindings for the input; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<TagsInputAction> | undefined>;
  onBeforeChange?: (tags: T[], details: ChangeDetails<TagsInputChangeReason>) => void;
  onChange?: (tags: T[], details: ChangeDetails<TagsInputChangeReason>) => void;
  /** A tag was added. */
  onAdd?: (tag: T) => void;
  /** A tag was removed (also by clearing). */
  onRemove?: (tag: T) => void;
  /** A tag was refused: already there, or the limit is reached. */
  onInvalid?: (tag: T, reason: TagsInputInvalidReason) => void;
}

/**
 * Free text entered as a list of tags: recipients, keywords, filters. Enter
 * (and the delimiter, and with options paste, Tab or leaving the field) turns
 * the typed text into a tag. With the caret at the start, Backspace and the
 * arrows select tags (in reading direction), Backspace or Delete removes the
 * selected one. Duplicates and a `max` are refused (`onInvalid`). Returns the
 * tags, actions, and the `root`, `input` and `clear` parts, and
 * `hiddenInputs` for a form; each tag is a `useTagsInputItem`.
 *
 * @example
 * const tags = useTagsInput({ modelValue: emails, addOnPaste: true, max: 5 });
 */
export function useTagsInput<T extends TagValue = string>(options: UseTagsInputOptions<T> = {}) {
  const element = useElement<HTMLElement>();
  const inputElement = useElement<HTMLInputElement>();
  const inputId = useId(() => toValue(options.id), 'tags-input');

  const delimiter = computed(() => toValue(options.delimiter) ?? ',');
  const disabled = computed(() => toValue(options.disabled) === true);
  const max = computed(() => toValue(options.max) ?? 0);
  const dir = useDirection(() => toValue(options.dir));
  const convert = (text: string) => (options.convertValue ? options.convertValue(text) : text as T);
  const display = (tag: T) => (options.displayValue ? options.displayValue(tag) : String(tag));

  const source = options.modelValue;
  const writable = isRef(source) && !isReadonly(source) ? source as Ref<T[] | null | undefined> : undefined;
  const initial = options.defaultValue ?? [];

  const model = useControllable<T[], TagsInputChangeReason>({
    // `null` from outside counts as no tags; so the getter, and a writable ref is written back here.
    value: () => {
      const value = toValue(source);
      return value === null ? [] : value;
    },
    defaultValue: initial,
    equals: (a, b) => a.length === b.length && a.every((tag, i) => tag === b[i]),
    onBeforeChange: options.onBeforeChange,
    onChange: (tags, details) => {
      if (writable)
        writable.value = tags;

      options.onChange?.(tags, details);
    },
  });

  const tags = computed(() => model.value.value);
  /** Whether the last attempt to add was refused (until the next keystroke). */
  const invalid = shallowRef(false);
  /** The selected tag's index (the arrows and Backspace select), `null` for none. */
  const selected = shallowRef<number | null>(null);
  const focused = shallowRef(false);

  watch(() => tags.value.length, (length) => {
    if (selected.value !== null && selected.value >= length)
      selected.value = length > 0 ? length - 1 : null;
  });

  /** Whether `tag` is already there: equal, or shown the same. */
  const has = (tag: T) => tags.value.some(existing => isEqual(existing, tag) || display(existing) === display(tag));

  /** Adds a tag made from text (trimmed). Returns whether it was added. */
  function add(text: string, details?: ChangeInit<TagsInputChangeReason>): boolean {
    const trimmed = text.trim();

    if (disabled.value || trimmed === '')
      return false;

    if (!options.convertValue && tags.value.some(tag => typeof tag === 'object'))
      throw new Error('TagsInput: object tags need a `convertValue` function.');

    const tag = convert(trimmed);
    const reason = max.value > 0 && tags.value.length >= max.value
      ? 'max'
      : (toValue(options.duplicate) !== true && has(tag) ? 'duplicate' : undefined);

    if (reason) {
      invalid.value = true;
      options.onInvalid?.(tag, reason);
      return false;
    }

    if (!model.set([...tags.value, tag], details ?? { reason: 'add', source: 'user' }))
      return false;

    options.onAdd?.(tag);
    return true;
  }

  /** Removes the tag at `index`. */
  function removeAt(index: number, details?: ChangeInit<TagsInputChangeReason>): boolean {
    const tag = tags.value[index];

    if (disabled.value || tag === undefined)
      return false;

    const next = tags.value.slice();
    next.splice(index, 1);

    if (!model.set(next, details ?? { reason: 'remove', source: 'user' }))
      return false;

    options.onRemove?.(tag);
    return true;
  }

  /** Removes every tag. */
  function clear(details?: ChangeInit<TagsInputChangeReason>): boolean {
    const removed = tags.value;

    if (disabled.value || removed.length === 0 || !model.set([], details ?? { reason: 'clear', source: 'user' }))
      return false;

    selected.value = null;
    removed.forEach(tag => options.onRemove?.(tag));
    return true;
  }

  /** Adds the input's text, clearing the input on success. */
  function addFromInput(target: HTMLInputElement, event: Event): boolean {
    if (!add(target.value, { reason: 'add', source: 'user', event }))
      return false;

    target.value = '';
    return true;
  }

  const contains = (node: EventTarget | null) => node instanceof Node && element.el.value?.contains(node) === true;

  // Typing with IME: Enter picks the composed text, it does not add a tag.
  let composing = false;

  const { resolve } = useKeymap<TagsInputAction>(DEFAULT_KEYMAP, () => toValue(options.keymap));

  // Parts -------------------------------------------------------------------

  const root = definePart(() => ({
    dir: dir.value,
    'data-disabled': disabled.value ? '' : undefined,
    'data-invalid': invalid.value ? '' : undefined,
    'data-focused': focused.value ? '' : undefined,
    onFocusin: () => {
      focused.value = true;
    },
    onFocusout: (event: FocusEvent) => {
      if (!contains(event.relatedTarget))
        focused.value = false;
    },
  }), element.setRef);

  const input = definePart(() => ({
    id: inputId.value,
    type: 'text',
    autocomplete: 'off',
    autocorrect: 'off',
    autocapitalize: 'off',
    disabled: disabled.value || undefined,
    'aria-invalid': invalid.value || undefined,
    'data-invalid': invalid.value ? '' : undefined,
    onCompositionstart: () => {
      composing = true;
    },
    onCompositionend: () => {
      // The keydown that ends a composition comes before this: wait for it.
      setTimeout(() => {
        composing = false;
      });
    },
    onInput: (event: InputEvent) => {
      invalid.value = false;
      const typed = event.data;
      const split = delimiter.value;

      if (typed === null || (typeof split === 'string' ? typed !== split : !split.test(typed)))
        return;

      // The delimiter was typed: the text before it is a tag.
      const target = event.target as HTMLInputElement;
      target.value = target.value.split(split).join('');

      if (target.value.trim() === '')
        target.value = '';
      else
        addFromInput(target, event);
    },
    onPaste: (event: ClipboardEvent) => {
      const text = event.clipboardData?.getData('text');

      if (toValue(options.addOnPaste) !== true || !text)
        return;

      event.preventDefault();

      for (const part of text.split(delimiter.value))
        add(part, { reason: 'paste', source: 'user', event });
    },
    onBlur: (event: FocusEvent) => {
      selected.value = null;
      const target = event.target as HTMLInputElement;

      if (toValue(options.addOnBlur) !== true || target.value === '')
        return;

      // Focus going into the popup this input controls (a combobox's list) picks from there instead.
      const controls = target.getAttribute('aria-controls');
      const next = event.relatedTarget as Element | null;

      if (controls && next?.closest(`#${CSS.escape(controls)}`))
        return;

      addFromInput(target, event);
    },
    onKeydown: (event: KeyboardEvent) => {
      const target = event.target as HTMLInputElement;

      if (event.key === 'Tab') {
        if (toValue(options.addOnTab) === true && target.value !== '' && addFromInput(target, event))
          event.preventDefault();
        return;
      }

      const action = resolve(event);

      if (action === 'add') {
        // Prevented right away, or Enter submits the form.
        if (!composing && !event.isComposing && target.value !== '') {
          event.preventDefault();
          addFromInput(target, event);
        }
        return;
      }

      if (!action) {
        if (!MODIFIERS.has(event.key))
          selected.value = null;
        return;
      }

      const count = tags.value.length;
      const atStart = target.selectionStart === 0 && target.selectionEnd === 0;

      if (count === 0 || (!atStart && action !== 'deselect'))
        return;

      const current = selected.value;
      const last = count - 1;
      const details = { reason: 'remove', source: 'user', event } as const;
      let next: number | null | undefined;

      switch (action) {
        case 'removeBackward':
          if (current === null) {
            next = last;
          }
          else if (removeAt(current, details)) {
            next = tags.value.length === 0 ? null : Math.max(0, current - 1);
          }
          break;
        case 'removeForward':
          if (current !== null && removeAt(current, details))
            next = tags.value.length === 0 ? null : Math.min(current, tags.value.length - 1);
          break;
        case 'left':
        case 'right': {
          const back = (action === 'left') !== (dir.value === 'rtl');

          if (back)
            next = current === null ? last : Math.max(0, current - 1);
          else if (current !== null)
            next = current === last ? null : current + 1;
          break;
        }
        case 'first':
        case 'last':
          if (current !== null)
            next = action === 'first' ? 0 : last;
          break;
        case 'deselect':
          if (current !== null)
            next = null;
          break;
      }

      if (next !== undefined) {
        event.preventDefault();
        selected.value = next;
      }
    },
  }), inputElement.setRef);

  const clearButton = definePart(() => ({
    type: 'button',
    disabled: disabled.value || undefined,
    'data-disabled': disabled.value ? '' : undefined,
    onClick: (event: MouseEvent) => {
      clear({ reason: 'clear', source: 'user', event });
      inputElement.el.value?.focus();
    },
  }));

  // Form --------------------------------------------------------------------

  /** The text a tag submits: its text, or JSON for an object. */
  const formValue = (tag: T) => (typeof tag === 'object' ? JSON.stringify(tag) : String(tag));

  const name = computed(() => toValue(options.name));
  const hasInput = computed(() => Boolean(name.value));

  /**
   * Bindings for the form inputs, one per tag (`FormData.getAll(name)`); with
   * `required` and no tags, one empty text input that fails validation.
   */
  const hiddenInputs = computed<InputHTMLAttributes[]>(() => {
    if (!hasInput.value)
      return [];

    const common: InputHTMLAttributes = {
      name: name.value,
      form: toValue(options.form),
      disabled: disabled.value || undefined,
      'aria-hidden': true,
      tabindex: -1,
      inert: true,
      style: HIDDEN_STYLE,
    };

    if (tags.value.length === 0)
      return toValue(options.required) === true ? [{ ...common, type: 'text', value: '', required: true }] : [];

    return tags.value.map(tag => ({ ...common, type: 'hidden', value: formValue(tag) }));
  });

  const owningForm = () => {
    const id = toValue(options.form);
    return id ? globalThis.document?.getElementById(id) : element.el.value?.closest('form');
  };

  useEventListener<Event>(() => (hasInput.value ? owningForm() : undefined), 'reset', () => {
    model.set(initial, { reason: 'reset', source: 'user' });
    selected.value = null;
    invalid.value = false;
  });

  useAgentDescriptor({
    kind: 'tags-input',
    // The input carries the name (its label).
    element: () => inputElement.el.value,
    state: () => ({ value: tags.value.map(display) }),
    disabled: () => disabled.value,
    actions: {
      add: (text: string) => add(String(text), { reason: 'add', source: 'agent' }),
      remove: (text: string) => removeAt(tags.value.findIndex(tag => display(tag) === String(text)), { reason: 'remove', source: 'agent' }),
      clear: () => clear({ reason: 'clear', source: 'agent' }),
    },
  });

  return {
    tags,
    /** Whether the last attempt to add was refused, until the next keystroke. */
    invalid,
    selected,
    focused,
    disabled,
    dir,
    /** The input's id. */
    inputId,
    /** The root element once bound. */
    element: element.el,
    /** The input element once bound. */
    inputElement: inputElement.el,
    display,
    add,
    removeAt,
    clear,
    hasInput,
    hiddenInputs,
    parts: { root, input, clear: clearButton },
  };
}

export type UseTagsInputReturn<T extends TagValue = TagValue> = ReturnType<typeof useTagsInput<T>>;
