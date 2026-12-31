import { computed, reactive, readonly, shallowReactive, shallowRef, toValue } from 'vue';
import type { ComputedRef, Ref } from 'vue';
import { get, isEqual, isObject, set, shallowEqualArray, shallowEqualRecord, toArray } from '@robonen/stdlib';
import { cloneFnDefault } from '@/composables/reactivity/useCloned';
import { tryOnMounted } from '@/composables/lifecycle/tryOnMounted';
import { provideFormContext } from './context';
import { normalizeFieldResult, runStandardSchema } from './validation';
import type {
  FieldBindingProps,
  FieldPath,
  FieldPathValue,
  FieldValidationResultDetail,
  FieldValidator,
  FormErrors,
  FormMeta,
  FormResetState,
  FormValidationResult,
  InvalidSubmissionHandler,
  PartialDeep,
  SetValueOptions,
  SubmissionHandler,
  UseFormOptions,
  UseFormReturn,
  ValidationTrigger,
} from './types';

export type {
  FieldArrayEntry,
  FieldBindingProps,
  FieldMeta,
  FieldPath,
  FieldPathValue,
  FieldValidationResult,
  FieldValidationResultDetail,
  FieldValidator,
  FormContext,
  FormErrors,
  FormMeta,
  FormResetState,
  FormResolver,
  FormResolverResult,
  FormValidationResult,
  InvalidSubmissionHandler,
  PartialDeep,
  SetValueOptions,
  SubmissionHandler,
  UseFieldArrayOptions,
  UseFieldArrayReturn,
  UseFieldOptions,
  UseFieldReturn,
  UseFormOptions,
  UseFormReturn,
  ValidationTrigger,
} from './types';

/**
 * Recursively assign `source` into the reactive `target`, deep-merging plain
 * objects and cloning leaf values so callers can't share mutable references.
 */
function deepAssign(target: Record<string, unknown>, source: Record<string, unknown>): void {
  for (const key of Object.keys(source)) {
    const value = source[key];
    const current = target[key];

    if (isObject(value) && isObject(current)) {
      deepAssign(current as Record<string, unknown>, value as Record<string, unknown>);
    }
    else {
      const cloned = cloneFnDefault(value);
      if (!Object.is(current, cloned))
        target[key] = cloned;
    }
  }
}

/**
 * @name useForm
 * @category Forms
 * @description Headless, performant form state management. Holds reactive `values`,
 * flat path-keyed `errors`/touched maps, derived `meta`, and a full set of
 * mutation/validation/submit/reset helpers. Validation accepts a
 * [Standard Schema](https://github.com/standard-schema/standard-schema)
 * (zod/valibot/arktype), a custom resolver, or per-field function validators.
 *
 * @param {UseFormOptions} [options={}] Initial values, schema/resolver, and validation triggers
 * @returns {UseFormReturn} The reactive form instance (also provided to descendant fields)
 *
 * @example
 * const { values, errors, handleSubmit } = useForm({
 *   initialValues: { email: '', age: 0 },
 *   schema: z.object({ email: z.string().email(), age: z.number().min(18) }),
 * });
 * const onSubmit = handleSubmit((output) => save(output));
 *
 * @example
 * // Inline binding with defineField
 * const form = useForm({ initialValues: { name: '' } });
 * const [name, nameProps] = form.defineField('name');
 * // <input v-model="name" v-bind="nameProps">
 *
 * @since 0.0.14
 */
export function useForm<TInput extends object, TOutput = TInput>(
  options: UseFormOptions<TInput, TOutput> = {},
): UseFormReturn<TInput, TOutput> {
  const {
    schema,
    resolver,
    validateOnMount = false,
    validateOn = 'submit',
    revalidateOn = 'value',
  } = options;

  // Cloned snapshot of the initial values, used as the dirty/reset baseline.
  let initialSnapshot = cloneFnDefault((toValue(options.initialValues) ?? {}) as PartialDeep<TInput>);

  const EMPTY_ERRORS: string[] = Object.freeze([]) as unknown as string[];

  const values = reactive(cloneFnDefault(initialSnapshot) as object) as TInput;
  const errorsMap = shallowRef<FormErrors>({});
  const touchedSet = shallowReactive(new Set<string>());

  const isValidating = shallowRef(false);
  const isSubmitting = shallowRef(false);
  const submitCount = shallowRef(0);

  // Field-level function validators registered by useField/defineField.
  const fieldValidators = new Map<string, Set<FieldValidator>>();
  // Every path a field has been declared for (drives setTouched("all")).
  const knownFields = new Set<string>();

  function readPath(path: string): unknown {
    return get(values, path);
  }

  function commitErrors(next: FormErrors): void {
    if (!shallowEqualRecord(errorsMap.value, next, shallowEqualArray))
      errorsMap.value = next;
  }

  // ---- derived state ----------------------------------------------------

  const errors = computed<FormErrors>(() => errorsMap.value);
  const isValid = computed<boolean>(() => Object.keys(errorsMap.value).length === 0);
  const isDirty = computed<boolean>(() => !isEqual(values, initialSnapshot));
  const isTouched = computed<boolean>(() => touchedSet.size > 0);

  const meta = computed<FormMeta>((prev) => {
    const dirty = isDirty.value;
    const valid = isValid.value;
    const touched = isTouched.value;
    const pending = isValidating.value;
    if (prev && prev.dirty === dirty && prev.valid === valid && prev.touched === touched && prev.pending === pending)
      return prev;
    return { dirty, valid, touched, pending };
  });

  // ---- trigger gating ---------------------------------------------------

  function effectiveTrigger(override?: ValidationTrigger): ValidationTrigger {
    return override ?? (submitCount.value > 0 ? revalidateOn : validateOn);
  }

  function shouldValidate(event: 'value' | 'blur', override?: ValidationTrigger): boolean {
    const trigger = effectiveTrigger(override);
    if (trigger === 'manual' || trigger === 'submit')
      return false;
    if (trigger === 'value')
      return true;
    return event === 'blur';
  }

  // ---- validation pipeline ---------------------------------------------

  let validationSeq = 0;

  async function runValidation(): Promise<FormValidationResult<TOutput>> {
    // Validate against the live reactive `values` — schema/resolver/validators
    // only READ it — so there is no deep clone on every keystroke. A plain
    // snapshot is materialised only for the (schemaless) success output.
    let resultErrors: FormErrors = {};
    let output: TOutput | undefined;

    if (schema) {
      const run = await runStandardSchema(schema, values);
      resultErrors = run.errors;
      output = run.output;
    }
    else if (resolver) {
      const run = await resolver(values as TInput);
      resultErrors = run.errors ?? {};
      output = run.values;
    }

    // Merge per-field function validators on top of schema/resolver errors.
    for (const [path, validators] of fieldValidators) {
      for (const validator of validators) {
        const messages = normalizeFieldResult(await validator(get(values, path), values as Record<string, unknown>));
        if (messages.length > 0)
          (resultErrors[path] ??= []).push(...messages);
      }
    }

    const valid = Object.keys(resultErrors).length === 0;

    return {
      valid,
      errors: resultErrors,
      output: valid ? (output ?? (cloneFnDefault(values) as unknown as TOutput)) : undefined,
    };
  }

  async function validate(): Promise<FormValidationResult<TOutput>> {
    const seq = ++validationSeq;
    isValidating.value = true;

    try {
      const result = await runValidation();
      // Apply only if this is still the latest run (drop stale async results).
      if (seq === validationSeq)
        commitErrors(result.errors);
      return result;
    }
    finally {
      if (seq === validationSeq)
        isValidating.value = false;
    }
  }

  async function validateField(path: FieldPath<TInput>): Promise<FieldValidationResultDetail> {
    const key = path as string;
    if (!schema && !resolver) {
      const validators = fieldValidators.get(key);
      const messages: string[] = [];
      if (validators) {
        for (const validator of validators) {
          const out = normalizeFieldResult(await validator(get(values, key), values as Record<string, unknown>));
          if (out.length > 0)
            messages.push(...out);
        }
      }
      const prev = errorsMap.value;
      const hadError = key in prev;
      if (messages.length > 0) {
        if (!shallowEqualArray(prev[key], messages))
          errorsMap.value = { ...prev, [key]: messages };
      }
      else if (hadError) {
        const next: FormErrors = {};
        for (const k of Object.keys(prev)) {
          if (k !== key)
            next[k] = prev[k]!;
        }
        errorsMap.value = next;
      }
      return { valid: messages.length === 0, errors: messages };
    }

    const result = await validate();
    const fieldErrors = result.errors[key] ?? EMPTY_ERRORS;
    return { valid: fieldErrors.length === 0, errors: fieldErrors };
  }

  // ---- queries ----------------------------------------------------------

  function getFieldValue<P extends FieldPath<TInput>>(path: P): FieldPathValue<TInput, P> {
    return readPath(path as string) as FieldPathValue<TInput, P>;
  }

  function getErrors(path: FieldPath<TInput>): string[] {
    return errorsMap.value[path as string] ?? EMPTY_ERRORS;
  }

  function getError(path: FieldPath<TInput>): string | undefined {
    return getErrors(path)[0];
  }

  function isFieldDirty(path: FieldPath<TInput>): boolean {
    return !isEqual(readPath(path as string), get(initialSnapshot, path as string));
  }

  function isFieldTouched(path: FieldPath<TInput>): boolean {
    return touchedSet.has(path as string);
  }

  function isFieldValid(path: FieldPath<TInput>): boolean {
    return getErrors(path).length === 0;
  }

  // ---- mutations --------------------------------------------------------

  function setFieldValue<P extends FieldPath<TInput>>(
    path: P,
    value: FieldPathValue<TInput, P>,
    setOptions?: SetValueOptions,
  ): void {
    set(values, path as string, value);

    if (setOptions?.shouldTouch) {
      touchedSet.add(path as string);
      knownFields.add(path as string);
    }

    const should = setOptions?.shouldValidate ?? shouldValidate('value');
    if (should)
      void validateField(path);
  }

  function setValues(next: PartialDeep<TInput>, setOptions?: { merge?: boolean }): void {
    const merge = setOptions?.merge ?? true;

    const nextObj = next as Record<string, unknown>;
    if (!merge) {
      for (const key of Object.keys(values as object)) {
        if (!(key in nextObj))
          delete (values as Record<string, unknown>)[key];
      }
    }

    deepAssign(values as Record<string, unknown>, nextObj);

    if (shouldValidate('value'))
      void validate();
  }

  function setFieldError(path: FieldPath<TInput>, message: string | string[] | null): void {
    const key = path as string;
    const prev = errorsMap.value;
    if (message === null) {
      if (!(key in prev))
        return;
      const next: FormErrors = {};
      for (const k of Object.keys(prev)) {
        if (k !== key)
          next[k] = prev[k]!;
      }
      errorsMap.value = next;
      return;
    }

    const messages = toArray(message);
    if (!shallowEqualArray(prev[key], messages))
      errorsMap.value = { ...prev, [key]: messages };
  }

  function setErrors(next: FormErrors): void {
    commitErrors({ ...next });
  }

  function setFieldTouched(path: FieldPath<TInput>, touched = true): void {
    if (touched)
      touchedSet.add(path as string);
    else
      touchedSet.delete(path as string);
    knownFields.add(path as string);
  }

  function setTouched(touched = true): void {
    if (!touched) {
      touchedSet.clear();
      return;
    }
    for (const path of knownFields)
      touchedSet.add(path);
  }

  // ---- reset ------------------------------------------------------------

  function resetForm(state?: FormResetState<TInput>): void {
    if (state?.values !== undefined)
      initialSnapshot = cloneFnDefault(state.values);

    const snapshot = initialSnapshot as Record<string, unknown>;
    for (const key of Object.keys(values as object)) {
      if (!(key in snapshot))
        delete (values as Record<string, unknown>)[key];
    }
    deepAssign(values as Record<string, unknown>, snapshot);

    commitErrors(state?.errors ? { ...state.errors } : {});

    touchedSet.clear();
    if (state?.touched) {
      for (const [key, value] of Object.entries(state.touched)) {
        if (value)
          touchedSet.add(key);
      }
    }

    submitCount.value = 0;
  }

  function resetField<P extends FieldPath<TInput>>(path: P, value?: FieldPathValue<TInput, P>): void {
    const key = path as string;
    const next = value !== undefined ? value : get(initialSnapshot, key);
    set(values, key, cloneFnDefault(next));
    setFieldError(path, null);
    touchedSet.delete(key);
  }

  // ---- handlers ---------------------------------------------------------

  function handleSubmit(
    onValid: SubmissionHandler<TOutput>,
    onInvalid?: InvalidSubmissionHandler,
  ): (event?: Event) => Promise<void> {
    return async (event?: Event) => {
      event?.preventDefault?.();
      submitCount.value += 1;
      isSubmitting.value = true;

      try {
        const result = await validate();

        if (result.valid) {
          await onValid(result.output as TOutput, event);
        }
        else {
          for (const path of Object.keys(result.errors)) {
            touchedSet.add(path);
            knownFields.add(path);
          }
          onInvalid?.(result.errors, event);
        }
      }
      finally {
        isSubmitting.value = false;
      }
    };
  }

  function handleReset(event?: Event): void {
    event?.preventDefault?.();
    resetForm();
  }

  function remapFieldPaths(basePath: string, indexMap: (index: number) => number | null): void {
    const prefix = `${basePath}.`;

    const rewriteKey = (key: string): string | null => {
      if (!key.startsWith(prefix))
        return key;

      const rest = key.slice(prefix.length);
      const dot = rest.indexOf('.');
      const index = Number(dot === -1 ? rest : rest.slice(0, dot));
      if (!Number.isInteger(index))
        return key;

      const mapped = indexMap(index);
      if (mapped === null)
        return null;

      return `${prefix}${mapped}${dot === -1 ? '' : rest.slice(dot)}`;
    };

    const nextErrors: FormErrors = {};
    for (const key of Object.keys(errorsMap.value)) {
      const mappedKey = rewriteKey(key);
      if (mappedKey !== null)
        nextErrors[mappedKey] = errorsMap.value[key]!;
    }
    commitErrors(nextErrors);

    const touchedKeys = [...touchedSet];
    let touchedChanged = false;
    const remappedTouched: string[] = [];
    for (let i = 0; i < touchedKeys.length; i++) {
      const original = touchedKeys[i]!;
      const mappedKey = rewriteKey(original);
      if (mappedKey !== original)
        touchedChanged = true;
      if (mappedKey !== null)
        remappedTouched.push(mappedKey);
    }
    if (touchedChanged) {
      touchedSet.clear();
      for (let i = 0; i < remappedTouched.length; i++)
        touchedSet.add(remappedTouched[i]!);
    }
  }

  // ---- binding ----------------------------------------------------------

  function registerValidator(path: string, validator: FieldValidator): void {
    let set_ = fieldValidators.get(path);
    if (!set_) {
      set_ = new Set();
      fieldValidators.set(path, set_);
    }
    set_.add(validator);
    knownFields.add(path);
  }

  function unregisterValidator(path: string, validator: FieldValidator): void {
    const set_ = fieldValidators.get(path);
    if (!set_)
      return;
    set_.delete(validator);
    if (set_.size === 0)
      fieldValidators.delete(path);
  }

  function defineField<P extends FieldPath<TInput>>(
    path: P,
    fieldOptions?: { validate?: FieldValidator<FieldPathValue<TInput, P>, TInput>; validateOn?: ValidationTrigger },
  ): [Ref<FieldPathValue<TInput, P>>, ComputedRef<FieldBindingProps>] {
    knownFields.add(path as string);

    if (fieldOptions?.validate)
      registerValidator(path as string, fieldOptions.validate as FieldValidator);

    const model = computed<FieldPathValue<TInput, P>>({
      get: () => getFieldValue(path),
      set: value => setFieldValue(path, value, { shouldValidate: shouldValidate('value', fieldOptions?.validateOn) }),
    });

    const onBlur = (): void => {
      touchedSet.add(path as string);
      if (shouldValidate('blur', fieldOptions?.validateOn))
        void validateField(path);
    };

    const hasError = computed(() => getErrors(path).length > 0);
    const props = computed<FieldBindingProps>((prev) => {
      const invalid = hasError.value ? true : undefined;
      if (prev && prev['aria-invalid'] === invalid)
        return prev;
      return {
        name: path as string,
        onBlur,
        'aria-invalid': invalid,
      };
    });

    return [model as Ref<FieldPathValue<TInput, P>>, props];
  }

  const formProps = {
    onSubmit: (event: Event): void => {
      event.preventDefault();
    },
    onReset: handleReset,
    novalidate: true,
  };

  const context: UseFormReturn<TInput, TOutput> = {
    values,
    errors,
    meta,
    isDirty,
    isValid,
    isValidating: readonly(isValidating),
    isSubmitting: readonly(isSubmitting),
    submitCount: readonly(submitCount),
    getFieldValue,
    getError,
    getErrors,
    isFieldDirty,
    isFieldTouched,
    isFieldValid,
    setFieldValue,
    setValues,
    setFieldError,
    setErrors,
    setFieldTouched,
    setTouched,
    validate,
    validateField,
    resetForm,
    resetField,
    handleSubmit,
    handleReset,
    defineField,
    formProps,
    _registerValidator: registerValidator,
    _unregisterValidator: unregisterValidator,
    _shouldValidate: trigger => (trigger === 'submit' ? true : shouldValidate(trigger)),
    _remapFieldPaths: remapFieldPaths,
  };

  provideFormContext(context as UseFormReturn);

  tryOnMounted(() => {
    if (validateOnMount)
      void validate();
  });

  return context;
}
