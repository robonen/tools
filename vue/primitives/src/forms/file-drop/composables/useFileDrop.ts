import type { ChangeDetails, ChangeInit } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import type { RejectedFile } from './validate';
import { remove as removeAt } from '@robonen/stdlib';
import { useControllable, useId } from '@robonen/vue';
import { computed, shallowRef, toValue, watch } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { HIDDEN_STYLE } from '../../../core/behaviors/hiddenStyle';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, useElement } from '../../../core/parts';
import { validateDroppedFiles } from './validate';

export type FileDropChangeReason = 'drop' | 'input' | 'remove' | 'clear' | 'programmatic';

export interface UseFileDropOptions {
  modelValue?: MaybeRefOrGetter<File[] | undefined>;
  defaultValue?: File[];
  /** Accepted MIME types or extensions (e.g. `'image/*,.pdf'` or `['image/png', '.jpg']`). */
  accept?: MaybeRefOrGetter<string | readonly string[] | undefined>;
  /** Allow selecting multiple files. @default true */
  multiple?: MaybeRefOrGetter<boolean | undefined>;
  /** Maximum total number of files allowed. */
  maxFiles?: MaybeRefOrGetter<number | undefined>;
  /** Maximum size per file in bytes. */
  maxSize?: MaybeRefOrGetter<number | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  name?: MaybeRefOrGetter<string | undefined>;
  form?: MaybeRefOrGetter<string | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  onBeforeChange?: (files: File[], details: ChangeDetails<FileDropChangeReason>) => void;
  onChange?: (files: File[], details: ChangeDetails<FileDropChangeReason>) => void;
  onReject?: (rejected: RejectedFile[]) => void;
}

export function useFileDrop(options: UseFileDropOptions = {}) {
  const rootEl = useElement<HTMLElement>();
  const dropzoneEl = useElement<HTMLElement>();
  const inputEl = useElement<HTMLInputElement>();
  const triggerEl = useElement<HTMLElement>();
  const clearEl = useElement<HTMLElement>();

  const id = useId(() => toValue(options.id), 'file-drop');
  const multiple = computed(() => toValue(options.multiple) !== false);
  const disabled = computed(() => toValue(options.disabled) === true);
  const required = computed(() => toValue(options.required) === true);
  const acceptAttr = computed<string | undefined>(() => {
    const raw = toValue(options.accept);
    if (!raw)
      return undefined;
    return typeof raw === 'string' ? raw : raw.join(',');
  });

  const initialDefault = options.defaultValue ?? [];
  const model = useControllable<File[], FileDropChangeReason>({
    value: options.modelValue,
    defaultValue: initialDefault,
    onBeforeChange: options.onBeforeChange,
    onChange: options.onChange,
  });

  const files = computed<File[]>(() => model.value.value);
  const rejected = shallowRef<RejectedFile[]>([]);
  const isDragging = shallowRef(false);
  let dragDepth = 0;

  // Keep native `<input type="file">` in sync via DataTransfer so FormData & `required` work.
  watch(files, (list) => {
    const el = inputEl.el.value;
    if (!el || typeof DataTransfer === 'undefined')
      return;
    try {
      const dt = new DataTransfer();
      for (let i = 0; i < list.length; i++)
        dt.items.add(list[i]!);
      el.files = dt.files;
    }
    catch {
      // Some non-browser environments disallow setting `input.files`.
    }
  }, { flush: 'post' });

  watch(() => inputEl.el.value?.form, (form, _prev, onCleanup) => {
    if (!form)
      return;
    const onReset = () => {
      rejected.value = [];
      model.set(initialDefault.slice(), { reason: 'clear', source: 'user' });
    };
    form.addEventListener('reset', onReset);
    onCleanup(() => form.removeEventListener('reset', onReset));
  }, { flush: 'post' });

  function addFiles(incoming: readonly File[], reason: 'drop' | 'input' | 'programmatic', event?: Event): void {
    if (disabled.value || incoming.length === 0)
      return;
    const maxFiles = multiple.value ? toValue(options.maxFiles) : 1;
    const base = multiple.value ? files.value : [];
    const result = validateDroppedFiles(incoming, {
      accept: toValue(options.accept),
      maxSize: toValue(options.maxSize),
      maxFiles,
      currentCount: base.length,
    });

    rejected.value = result.rejected;
    if (result.rejected.length > 0)
      options.onReject?.(result.rejected);

    if (result.accepted.length > 0) {
      const source = reason === 'programmatic' ? 'api' : 'user';
      model.set([...base, ...result.accepted], { reason, source, event });
    }
  }

  function removeFile(index: number, init?: ChangeInit<FileDropChangeReason>): boolean {
    if (disabled.value || index < 0 || index >= files.value.length)
      return false;
    return model.set(removeAt(files.value, index), init ?? { reason: 'remove', source: 'user' });
  }

  function clear(init?: ChangeInit<FileDropChangeReason>): boolean {
    if (disabled.value)
      return false;
    const accepted = model.set([], init ?? { reason: 'clear', source: 'user' });
    if (accepted) {
      rejected.value = [];
      if (inputEl.el.value)
        inputEl.el.value.value = '';
    }
    return accepted;
  }

  function openPicker(): void {
    if (!disabled.value)
      inputEl.el.value?.click();
  }

  const isTriggerNativeButton = useNativeButton(triggerEl.el);
  const isClearNativeButton = useNativeButton(clearEl.el);

  function onDropzoneClick(): void {
    openPicker();
  }

  function onDropzoneKeydown(event: KeyboardEvent): void {
    if (disabled.value)
      return;
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      openPicker();
    }
  }

  function onDragenter(event: DragEvent): void {
    event.preventDefault();
    if (disabled.value)
      return;
    dragDepth += 1;
    isDragging.value = true;
  }

  function onDragover(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer)
      event.dataTransfer.dropEffect = disabled.value ? 'none' : 'copy';
  }

  function onDragleave(event: DragEvent): void {
    event.preventDefault();
    if (disabled.value)
      return;
    dragDepth = Math.max(0, dragDepth - 1);
    if (dragDepth === 0)
      isDragging.value = false;
  }

  function onDrop(event: DragEvent): void {
    event.preventDefault();
    dragDepth = 0;
    isDragging.value = false;
    if (disabled.value)
      return;
    const dropped = event.dataTransfer?.files ? Array.from(event.dataTransfer.files) : [];
    addFiles(dropped, 'drop', event);
  }

  function onInputChange(event: Event): void {
    const target = event.target as HTMLInputElement;
    const picked = target.files ? Array.from(target.files) : [];
    addFiles(picked, 'input', event);
  }

  function onTriggerClick(event: MouseEvent): void {
    event.stopPropagation();
    openPicker();
  }

  function onClearClick(event: MouseEvent): void {
    clear({ reason: 'clear', source: 'user', event });
  }

  const root = definePart(() => ({
    id: id.value,
    'data-file-drop': '',
    'data-dragging': isDragging.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-count': files.value.length,
  }), rootEl.setRef);

  const dropzone = definePart(() => ({
    role: 'button' as const,
    tabindex: disabled.value ? undefined : 0,
    'aria-disabled': disabled.value || undefined,
    'data-file-dropzone': '',
    'data-dragging': isDragging.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    onClick: onDropzoneClick,
    onKeydown: onDropzoneKeydown,
    onDragenter,
    onDragover,
    onDragleave,
    onDrop,
  }), dropzoneEl.setRef);

  const input = definePart(() => ({
    type: 'file' as const,
    name: toValue(options.name),
    form: toValue(options.form),
    accept: acceptAttr.value,
    multiple: multiple.value || undefined,
    disabled: disabled.value || undefined,
    required: required.value || undefined,
    tabindex: -1,
    'aria-hidden': 'true' as const,
    inert: '' as const,
    style: HIDDEN_STYLE,
    onChange: onInputChange,
  }), inputEl.setRef);

  const trigger = definePart(() => ({
    ...nativeButtonAttrs(isTriggerNativeButton.value, disabled.value),
    onClick: onTriggerClick,
  }), triggerEl.setRef);

  const clearButton = definePart(() => ({
    ...nativeButtonAttrs(isClearNativeButton.value, disabled.value || files.value.length === 0),
    onClick: onClearClick,
  }), clearEl.setRef);

  useAgentDescriptor({
    kind: 'file-drop',
    element: () => dropzoneEl.el.value ?? rootEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      count: files.value.length,
      names: files.value.map(f => f.name),
      rejectedCount: rejected.value.length,
    }),
    actions: {
      clear: () => {
        clear({ reason: 'clear', source: 'agent' });
      },
      removeFile: (index: unknown) => {
        const idx = Number(index);
        if (Number.isFinite(idx))
          removeFile(idx, { reason: 'remove', source: 'agent' });
      },
    },
  });

  return {
    id,
    files,
    rejected,
    isDragging,
    multiple,
    disabled,
    required,
    element: rootEl.el,
    inputElement: inputEl.el,
    addFiles,
    removeFile,
    clear,
    openPicker,
    parts: {
      root,
      dropzone,
      input,
      trigger,
      clear: clearButton,
    },
  };
}

export type UseFileDropReturn = ReturnType<typeof useFileDrop>;
