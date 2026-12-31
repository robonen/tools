import type {
  FormResolver,
  InvalidSubmissionHandler,
  StandardSchemaV1,
  SubmissionHandler,
  UseFormOptions,
  ValidationTrigger,
} from '@robonen/vue';
import type { MaybeRefOrGetter } from 'vue';
import { useId, useForm as useToolkitForm } from '@robonen/vue';
import { computed, nextTick, toValue } from 'vue';
import { useAgentDescriptor } from '../../../core/agent/descriptor';
import { nativeButtonAttrs, useNativeButton } from '../../../core/behaviors/useNativeButton';
import { definePart, useElement } from '../../../core/parts';

export interface UseFormPrimitiveOptions<TValues extends Record<string, unknown> = Record<string, unknown>> {
  initialValues?: TValues;
  schema?: StandardSchemaV1<unknown, TValues>;
  resolver?: FormResolver<TValues>;
  validateOn?: ValidationTrigger;
  validateOnMount?: boolean;
  /** Disable native browser validation bubbles so custom field errors take over. @default true */
  novalidate?: MaybeRefOrGetter<boolean | undefined>;
  /** Automatically focus the first invalid field when submission fails validation. @default true */
  focusFirstInvalid?: MaybeRefOrGetter<boolean | undefined>;
  disabled?: MaybeRefOrGetter<boolean | undefined>;
  id?: MaybeRefOrGetter<string | undefined>;
  onSubmit?: SubmissionHandler<TValues>;
  onInvalid?: InvalidSubmissionHandler<TValues>;
}

export function useForm<TValues extends Record<string, unknown> = Record<string, unknown>>(
  options: UseFormPrimitiveOptions<TValues> = {},
) {
  const formEl = useElement<HTMLFormElement>();
  const submitEl = useElement<HTMLElement>();
  const resetEl = useElement<HTMLElement>();
  const id = useId(() => toValue(options.id), 'form');
  const disabled = computed(() => toValue(options.disabled) === true);
  const novalidate = computed(() => toValue(options.novalidate) !== false);
  const focusFirstInvalid = computed(() => toValue(options.focusFirstInvalid) !== false);

  const engine = useToolkitForm<TValues>({
    initialValues: options.initialValues,
    schema: options.schema,
    resolver: options.resolver,
    validateOn: options.validateOn,
    validateOnMount: options.validateOnMount,
  } as UseFormOptions<TValues>);

  const innerSubmit = engine.handleSubmit(
    async (values, ctx) => {
      if (disabled.value)
        return;
      await options.onSubmit?.(values, ctx);
    },
    (ctx) => {
      if (focusFirstInvalid.value && formEl.el.value) {
        void nextTick(() => {
          const root = formEl.el.value;
          if (!root)
            return;
          const focusableInvalid = root.querySelector<HTMLElement>(
            'input[aria-invalid="true"]:not([disabled]), textarea[aria-invalid="true"]:not([disabled]), select[aria-invalid="true"]:not([disabled]), [aria-invalid="true"][tabindex]:not([tabindex="-1"]), [data-invalid] input:not([disabled]), [data-invalid] textarea:not([disabled]), [data-invalid] select:not([disabled])',
          );
          focusableInvalid?.focus({ preventScroll: true });
        });
      }
      options.onInvalid?.(ctx);
    },
  );

  async function submitHandler(event?: Event): Promise<void> {
    if (disabled.value) {
      event?.preventDefault?.();
      return;
    }
    await innerSubmit(event);
  }

  const isSubmitNativeButton = useNativeButton(submitEl.el);
  const isResetNativeButton = useNativeButton(resetEl.el);

  function onRootSubmit(event: Event): void {
    void submitHandler(event);
  }

  function onRootReset(event: Event): void {
    event.preventDefault();
    if (!disabled.value)
      engine.resetForm();
  }

  function onNonNativeSubmitClick(event: MouseEvent): void {
    if (!isSubmitNativeButton.value && !disabled.value && !engine.isSubmitting.value)
      void submitHandler(event);
  }

  function onNonNativeResetClick(): void {
    if (!isResetNativeButton.value && !disabled.value && !engine.isSubmitting.value)
      engine.resetForm();
  }

  const root = definePart(() => ({
    id: id.value,
    novalidate: novalidate.value || undefined,
    'data-form': '',
    'data-submitting': engine.isSubmitting.value ? '' : undefined,
    'data-dirty': engine.isDirty.value ? '' : undefined,
    'data-valid': engine.isValid.value ? '' : undefined,
    'data-disabled': disabled.value ? '' : undefined,
    onSubmit: onRootSubmit,
    onReset: onRootReset,
  }), formEl.setRef);

  const submit = definePart(() => ({
    ...nativeButtonAttrs(isSubmitNativeButton.value, disabled.value || engine.isSubmitting.value, 'submit'),
    'aria-busy': engine.isSubmitting.value || undefined,
    'data-submitting': engine.isSubmitting.value ? '' : undefined,
    onClick: isSubmitNativeButton.value ? undefined : onNonNativeSubmitClick,
  }), submitEl.setRef);

  const reset = definePart(() => ({
    ...nativeButtonAttrs(isResetNativeButton.value, disabled.value || engine.isSubmitting.value, 'reset'),
    onClick: isResetNativeButton.value ? undefined : onNonNativeResetClick,
  }), resetEl.setRef);

  useAgentDescriptor({
    kind: 'form',
    element: () => formEl.el.value,
    disabled: () => disabled.value,
    state: () => ({
      dirty: engine.meta.value.dirty,
      valid: engine.meta.value.valid,
      submitting: engine.isSubmitting.value,
      errors: engine.errors.value,
    }),
    actions: {
      submit: () => {
        void submitHandler();
      },
      reset: () => {
        engine.resetForm();
      },
    },
  });

  return {
    id,
    disabled,
    engine,
    values: engine.values,
    errors: engine.errors,
    meta: engine.meta,
    isSubmitting: engine.isSubmitting,
    submit: submitHandler,
    reset: engine.resetForm,
    validate: engine.validate,
    element: formEl.el,
    parts: {
      root,
      submit,
      reset,
    },
  };
}

export type UseFormPrimitiveReturn<TValues extends Record<string, unknown> = Record<string, unknown>>
  = ReturnType<typeof useForm<TValues>>;
