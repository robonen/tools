import type { ChangeDetails, ChangeInit, Keymap } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { getActiveElement, getOwnerDocument } from '@robonen/platform/browsers';
import { useControllable, useEventListener, useId, useKeymap, useTimeoutFn } from '@robonen/vue';
import { computed, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { useFormControl } from '../../../core/behaviors/useFormControl';
import { definePart, useElement } from '../../../core/parts';
import { useDirection } from '../../../utilities/config-provider/useDirection';

/** What switches the preview to editing: focusing it, double-clicking it, or only a trigger or code. */
export type EditableActivationMode = 'focus' | 'dblclick' | 'none';
/** What saves the draft: leaving the field, Enter, both, or only a trigger or code. */
export type EditableSubmitMode = 'blur' | 'enter' | 'both' | 'none';
export type EditableChangeReason = 'submit' | 'reset';
export type EditableEditingReason = 'edit' | 'submit' | 'cancel' | 'reset';
export type EditableAction = 'submit' | 'cancel' | 'edit';

export interface EditablePlaceholder {
  edit: string;
  preview: string;
}

const INPUT_KEYMAP: Keymap<EditableAction> = { Enter: 'submit', Escape: 'cancel' };
const PREVIEW_KEYMAP: Keymap<EditableAction> = { Enter: 'edit', F2: 'edit' };

const HIDDEN = 'display:none';

export interface UseEditableOptions {
  /** The controlled value; a writable ref is written back. `undefined` leaves it uncontrolled. */
  modelValue?: MaybeRefOrGetter<string | undefined>;
  /** The initial value while uncontrolled, and the one `form.reset()` restores. @default '' */
  defaultValue?: string;
  /** Whether it is being edited, controlled; a writable ref is written back. */
  editing?: MaybeRefOrGetter<boolean | undefined>;
  /** Starts in editing. @default false */
  defaultEditing?: boolean;
  /** The text for an empty value: one for both, or `{ edit, preview }`. @default 'Enter text…' */
  placeholder?: MaybeRefOrGetter<string | EditablePlaceholder | undefined>;
  /** @default 'focus' */
  activationMode?: MaybeRefOrGetter<EditableActivationMode | undefined>;
  /** @default 'blur' */
  submitMode?: MaybeRefOrGetter<EditableSubmitMode | undefined>;
  /** Selects the text when editing starts. */
  selectOnFocus?: MaybeRefOrGetter<boolean | undefined>;
  /** The preview and the input share a grid cell, so the input is as wide as the text. */
  autoResize?: MaybeRefOrGetter<boolean | undefined>;
  maxLength?: MaybeRefOrGetter<number | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  /** An empty value makes the form invalid. */
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** @default the `ConfigProvider` direction, else `'ltr'` */
  dir?: MaybeRefOrGetter<'ltr' | 'rtl' | undefined>;
  /** The input's id. */
  id?: MaybeRefOrGetter<string | undefined>;
  /** Form field name; a hidden input submits the value under it. */
  name?: MaybeRefOrGetter<string | undefined>;
  /** The id of a `<form>` elsewhere on the page. */
  form?: MaybeRefOrGetter<string | undefined>;
  /** Extra key bindings for the input and the preview; `null` removes one. */
  keymap?: MaybeRefOrGetter<Keymap<EditableAction> | undefined>;
  onBeforeChange?: (value: string, details: ChangeDetails<EditableChangeReason>) => void;
  onChange?: (value: string, details: ChangeDetails<EditableChangeReason>) => void;
  onEditingChange?: (editing: boolean, details: ChangeDetails<EditableEditingReason>) => void;
  /** The draft was saved (also when it did not change). */
  onSubmit?: (value: string) => void;
  /** The draft was dropped. */
  onCancel?: () => void;
}

/**
 * Text shown as is until edited in place: titles, labels, table cells.
 * The preview turns into an input on focus or double-click (or a trigger);
 * Enter or leaving it saves the draft, Escape drops it, as `submitMode`
 * says. Returns the value, the draft, actions, and the parts: `root`,
 * `area`, `preview`, `input`, `editTrigger`, `submitTrigger`,
 * `cancelTrigger` and `hiddenInput`.
 *
 * @example
 * const { parts: { root, preview, input } } = useEditable({ modelValue: title, submitMode: 'both' });
 */
export function useEditable(options: UseEditableOptions = {}) {
  const element = useElement<HTMLElement>();
  const inputElement = useElement<HTMLInputElement>();
  const inputId = useId(() => toValue(options.id), 'editable');

  const activationMode = computed<EditableActivationMode>(() => toValue(options.activationMode) ?? 'focus');
  const submitMode = computed<EditableSubmitMode>(() => toValue(options.submitMode) ?? 'blur');
  const autoResize = computed(() => toValue(options.autoResize) === true);
  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const dir = useDirection(() => toValue(options.dir));
  const placeholder = computed<EditablePlaceholder>(() => {
    const text = toValue(options.placeholder) ?? 'Enter text…';
    return typeof text === 'string' ? { edit: text, preview: text } : text;
  });

  const initial = options.defaultValue ?? '';
  const model = useControllable<string, EditableChangeReason>({
    value: options.modelValue,
    defaultValue: initial,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });
  const editingModel = useControllable<boolean, EditableEditingReason>({
    value: options.editing,
    defaultValue: options.defaultEditing === true,
    onChange: options.onEditingChange,
  });

  const value = computed(() => model.value.value);
  const editing = computed(() => editingModel.value.value);
  const isEmpty = computed(() => value.value === '');

  /** The text being edited; follows the value while not editing. */
  const draft = shallowRef(value.value);

  watch(value, (next) => {
    if (!editing.value)
      draft.value = next;
  });

  /** Starts editing with the current value. Refused while disabled or readonly. */
  function edit(details?: ChangeInit<EditableEditingReason>): boolean {
    if (disabled.value || readonly.value || editing.value)
      return false;

    draft.value = value.value;
    return editingModel.set(true, details ?? { reason: 'edit', source: 'user' });
  }

  /** Saves the draft and stops editing. */
  function submit(details?: ChangeInit<EditableEditingReason>): boolean {
    if (!editing.value)
      return false;

    const text = draft.value;
    model.set(text, { reason: 'submit', source: details?.source ?? 'user', event: details?.event });
    editingModel.set(false, details ?? { reason: 'submit', source: 'user' });
    options.onSubmit?.(text);
    return true;
  }

  /** Drops the draft and stops editing. */
  function cancel(details?: ChangeInit<EditableEditingReason>): boolean {
    if (!editing.value)
      return false;

    draft.value = value.value;
    editingModel.set(false, details ?? { reason: 'cancel', source: 'user' });
    options.onCancel?.();
    return true;
  }

  /** Leaving the field: saves or drops the draft, as `submitMode` says. */
  function dismiss(event: Event): void {
    if (!editing.value)
      return;

    if (submitMode.value === 'blur' || submitMode.value === 'both')
      submit({ reason: 'submit', source: 'user', event });
    else
      cancel({ reason: 'cancel', source: 'user', event });
  }

  // Focus moves to the input when editing starts (or the input mounts while editing).
  watch([editing, inputElement.el], ([isEditing, el], [wasEditing, previousEl]) => {
    if (!isEditing || !el || (wasEditing && el === previousEl))
      return;

    el.focus({ preventScroll: true });

    if (toValue(options.selectOnFocus) === true)
      el.select();
  }, { flush: 'post' });

  const contains = (node: EventTarget | null) => {
    const el = element.el.value;
    return el !== null && node instanceof Node && el.contains(node);
  };

  // Focus leaving the root ends editing. Hiding the focused preview or trigger
  // reports focus going nowhere before the input takes it, so where focus
  // really went is checked a task later.
  let pendingFocusEvent: FocusEvent | undefined;
  const focusCheck = useTimeoutFn(() => {
    const event = pendingFocusEvent;
    pendingFocusEvent = undefined;
    if (event && !contains(getActiveElement(getOwnerDocument(element.el.value) ?? undefined)))
      dismiss(event);
  }, 0, { immediate: false });

  // A press on something outside that takes no focus ends editing too.
  useEventListener<PointerEvent>(
    () => (editing.value ? getOwnerDocument(element.el.value) ?? undefined : undefined),
    'pointerdown',
    (event: PointerEvent) => {
      if (!contains(event.target))
        dismiss(event);
    },
    { capture: true },
  );

  const { resolve } = useKeymap<EditableAction>(INPUT_KEYMAP, () => toValue(options.keymap));
  const { resolve: resolvePreview } = useKeymap<EditableAction>(PREVIEW_KEYMAP, () => toValue(options.keymap));

  // Parts -------------------------------------------------------------------

  const state = () => ({
    'data-state': editing.value ? 'edit' : 'preview',
    'data-empty': isEmpty.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
  });

  const root = definePart(() => ({
    dir: dir.value,
    ...state(),
    onFocusout: (event: FocusEvent) => {
      if (!editing.value || contains(event.relatedTarget))
        return;

      pendingFocusEvent = event;
      focusCheck.start();
    },
  }), element.setRef);

  const area = definePart(() => ({
    ...state(),
    style: autoResize.value ? 'display:inline-grid' : undefined,
  }));

  /** Shown or hidden; with `autoResize` it keeps its place in the grid. */
  const visibility = (shown: boolean, grid: string) => {
    if (autoResize.value)
      return { hidden: undefined, style: `grid-area:1/1;${grid}${shown ? '' : 'visibility:hidden;'}` };

    return { hidden: shown ? undefined : true, style: shown ? undefined : HIDDEN };
  };

  const preview = definePart(() => {
    const activates = activationMode.value !== 'none' && !disabled.value && !readonly.value;

    return {
      ...visibility(!editing.value, 'white-space:pre;user-select:none;overflow:hidden;text-overflow:ellipsis;'),
      tabindex: activates ? 0 : undefined,
      role: activates ? 'button' : undefined,
      'data-state': editing.value ? 'edit' : 'preview',
      'data-placeholder-shown': isEmpty.value ? '' : undefined,
      'data-disabled': disabled.value ? '' : undefined,
      'data-readonly': readonly.value ? '' : undefined,
      onFocus: (event: FocusEvent) => {
        if (activationMode.value === 'focus')
          edit({ reason: 'edit', source: 'user', event });
      },
      onDblclick: (event: MouseEvent) => {
        if (activationMode.value === 'dblclick')
          edit({ reason: 'edit', source: 'user', event });
      },
      onKeydown: (event: KeyboardEvent) => {
        if (activationMode.value !== 'none' && resolvePreview(event) === 'edit') {
          event.preventDefault();
          edit({ reason: 'edit', source: 'user', event });
        }
      },
    };
  });

  /** The text the preview shows: the value, or the placeholder when empty. */
  const previewText = computed(() => value.value || placeholder.value.preview);

  const input = definePart(() => ({
    ...visibility(editing.value, 'all:unset;'),
    id: inputId.value,
    value: draft.value,
    placeholder: placeholder.value.edit || undefined,
    disabled: disabled.value || undefined,
    readonly: readonly.value || undefined,
    maxlength: toValue(options.maxLength),
    'data-state': editing.value ? 'edit' : 'preview',
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    onInput: (event: Event) => {
      draft.value = (event.target as HTMLInputElement).value;
    },
    onKeydown: (event: KeyboardEvent) => {
      if (event.isComposing)
        return;

      const action = resolve(event);
      const details = { source: 'user', event } as const;

      if (action === 'cancel') {
        event.preventDefault();
        cancel({ ...details, reason: 'cancel' });
      }
      else if (action === 'submit' && (submitMode.value === 'enter' || submitMode.value === 'both')) {
        event.preventDefault();
        submit({ ...details, reason: 'submit' });
      }
    },
  }), inputElement.setRef);

  const trigger = (action: EditableAction, shown: () => boolean) => definePart(() => {
    const visible = shown();

    return {
      type: 'button',
      disabled: disabled.value || undefined,
      'aria-disabled': disabled.value || undefined,
      'data-disabled': disabled.value ? '' : undefined,
      hidden: visible ? undefined : true,
      style: visible ? undefined : HIDDEN,
      onClick: (event: MouseEvent) => {
        const details = { source: 'user', event } as const;

        if (action === 'edit')
          edit({ ...details, reason: 'edit' });
        else if (action === 'submit')
          submit({ ...details, reason: 'submit' });
        else
          cancel({ ...details, reason: 'cancel' });
      },
    };
  });

  const formControl = useFormControl({
    name: () => toValue(options.name),
    value: () => value.value,
    required: () => toValue(options.required),
    disabled: () => disabled.value,
    form: () => toValue(options.form),
    onReset: () => {
      model.set(initial, { reason: 'reset', source: 'user' });
      draft.value = initial;
      editingModel.set(false, { reason: 'reset', source: 'user' });
    },
  });

  useAgentDescriptor({
    kind: 'editable',
    // The input carries the name (its label), also while hidden.
    element: () => inputElement.el.value,
    state: () => ({ value: value.value, editing: editing.value }),
    disabled: () => disabled.value || readonly.value,
    actions: {
      setValue: (text: string) => {
        if (disabled.value || readonly.value)
          return false;

        draft.value = String(text);
        return editing.value
          ? submit({ reason: 'submit', source: 'agent' })
          : model.set(draft.value, { reason: 'submit', source: 'agent' });
      },
    },
  });

  return {
    value,
    /** The text being edited. */
    draft,
    editing,
    isEmpty,
    placeholder,
    previewText,
    disabled,
    readonly,
    dir,
    /** The input's id. */
    inputId,
    /** The root element once bound. */
    element: element.el,
    /** The input element once bound. */
    inputElement: inputElement.el,
    edit,
    submit,
    cancel,
    /** Whether the hidden form input should render (the field has a name). */
    hasInput: formControl.hasInput,
    parts: {
      root,
      area,
      preview,
      input,
      editTrigger: trigger('edit', () => !editing.value),
      submitTrigger: trigger('submit', () => editing.value),
      cancelTrigger: trigger('cancel', () => editing.value),
      hiddenInput: formControl.input,
    },
  };
}

export type UseEditableReturn = ReturnType<typeof useEditable>;
