import type { FieldValidator, StandardSchemaV1, ValidationTrigger } from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useId, useField as useToolkitField } from '@robonen/vue';
import { computed, shallowRef, toValue } from 'vue';
import { definePart, useElement } from '../../../core/parts';

export interface UseFieldPrimitiveOptions<T = unknown> {
  /** Dotted field name binding into an ancestor `FormRoot` (or standalone key). */
  name?: MaybeRefOrGetter<string | undefined>;
  /** Standalone initial value when not inside a `FormRoot`. */
  initialValue?: T;
  /** Per-field validator function. */
  validate?: FieldValidator<T>;
  /** Standard Schema validator (zod / valibot / arktype). */
  schema?: StandardSchemaV1<unknown, T>;
  validateOn?: ValidationTrigger;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  readonly?: MaybeRefOrGetter<boolean | undefined>;
  required?: MaybeRefOrGetter<boolean | undefined>;
  /** Explicit error message override (for standalone / server errors). */
  error?: MaybeRefOrGetter<string | undefined>;
  /** Explicit id applied to the field control. */
  id?: MaybeRefOrGetter<string | undefined>;
}

export function useField<T = unknown>(options: UseFieldPrimitiveOptions<T> = {}) {
  const rootEl = useElement<HTMLElement>();
  const controlId = useId(() => toValue(options.id), 'field');
  const labelId = useId(undefined, 'field-label');
  const descriptionId = useId(undefined, 'field-desc');
  const errorId = useId(undefined, 'field-err');

  const disabled = computed(() => toValue(options.disabled) === true);
  const readonly = computed(() => toValue(options.readonly) === true);
  const required = computed(() => toValue(options.required) === true);

  const hasLabel = shallowRef(false);
  const hasDescription = shallowRef(false);
  const hasErrorEl = shallowRef(false);

  const bound = options.name !== undefined
    ? useToolkitField<T>(() => toValue(options.name) ?? controlId.value, {
        initialValue: options.initialValue,
        validate: options.validate,
        schema: options.schema,
        validateOn: options.validateOn,
      })
    : null;

  const errorMessage = computed<string | undefined>(() =>
    toValue(options.error) ?? bound?.errorMessage.value);
  const errors = computed<string[]>(() => {
    const explicit = toValue(options.error);
    if (explicit)
      return [explicit];
    return bound?.errors.value ?? [];
  });
  const invalid = computed<boolean>(() => Boolean(errorMessage.value));

  const describedBy = computed<string | undefined>(() => {
    const ids: string[] = [];
    if (hasDescription.value)
      ids.push(descriptionId.value);
    if (invalid.value && hasErrorEl.value)
      ids.push(errorId.value);
    return ids.length > 0 ? ids.join(' ') : undefined;
  });

  const root = definePart(() => ({
    'data-field': '',
    'data-invalid': invalid.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-readonly': readonly.value ? '' : undefined,
    'data-required': required.value ? '' : undefined,
  }), rootEl.setRef);

  function setLabelRef(el: unknown): void {
    hasLabel.value = el !== null;
  }
  function setDescriptionRef(el: unknown): void {
    hasDescription.value = el !== null;
  }
  function setErrorRef(el: unknown): void {
    hasErrorEl.value = el !== null;
  }
  function onControlBlur(): void {
    bound?.handleBlur();
  }

  const label = definePart(() => ({
    id: labelId.value,
    for: controlId.value,
    'data-field-label': '',
    'data-invalid': invalid.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    'data-required': required.value ? '' : undefined,
  }), setLabelRef);

  const control = definePart(() => ({
    id: controlId.value,
    name: toValue(options.name),
    disabled: disabled.value || undefined,
    readonly: readonly.value || undefined,
    required: required.value || undefined,
    'aria-labelledby': hasLabel.value ? labelId.value : undefined,
    'aria-describedby': describedBy.value,
    'aria-errormessage': invalid.value && hasErrorEl.value ? errorId.value : undefined,
    'aria-invalid': invalid.value || undefined,
    'aria-required': required.value || undefined,
    'data-invalid': invalid.value ? '' : undefined,
    onBlur: onControlBlur,
  }));

  const description = definePart(() => ({
    id: descriptionId.value,
    'data-field-description': '',
  }), setDescriptionRef);

  const error = definePart(() => ({
    id: errorId.value,
    role: 'alert' as const,
    'data-field-error': '',
  }), setErrorRef);

  return {
    controlId,
    labelId,
    descriptionId,
    errorId,
    disabled,
    readonly,
    required,
    invalid,
    errorMessage,
    errors,
    field: bound,
    element: rootEl.el,
    parts: {
      root,
      label,
      control,
      description,
      error,
    },
  };
}

export type UseFieldPrimitiveReturn<T = unknown> = ReturnType<typeof useField<T>>;
