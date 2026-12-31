<script setup lang="ts">
import { defineComponent, h } from 'vue';
import { useForm } from '../useForm';
import { useFormContext } from './index';

interface Profile {
  username: string;
  bio: string;
}

// A descendant "field" component that reaches the form purely through context —
// it receives no props and is never told which form it belongs to.
const ContextField = defineComponent({
  props: {
    path: { type: String, required: true },
    label: { type: String, required: true },
    multiline: { type: Boolean, default: false },
  },
  setup(props) {
    const form = useFormContext<Profile>();

    // Graceful standalone behaviour when no form ancestor is present.
    if (!form) {
      return () =>
        h('p', { class: 'text-xs text-amber-600 dark:text-amber-400' }, 'No form context found.');
    }

    const tag = props.multiline ? 'textarea' : 'input';
    const inputClass
      = 'w-full rounded-lg border border-border bg-bg px-3 py-2 text-sm text-fg placeholder:text-fg-subtle transition focus:border-accent focus:outline-none focus:ring-2 focus:ring-ring';

    return () =>
      h('div', { class: 'flex flex-col gap-1.5' }, [
        h(
          'label',
          { class: 'text-xs font-medium uppercase tracking-wide text-fg-subtle' },
          props.label,
        ),
        h(tag, {
          'class': inputClass,
          'rows': props.multiline ? 2 : undefined,
          'value': form.getFieldValue(props.path as keyof Profile),
          'aria-invalid': form.getErrors(props.path as keyof Profile).length > 0 || undefined,
          'onInput': (event: Event) =>
            form.setFieldValue(
              props.path as keyof Profile,
              (event.target as HTMLInputElement).value,
              { shouldTouch: true },
            ),
        }),
      ]);
  },
});

const form = useForm<Profile>({
  initialValues: { username: 'grace', bio: 'Compiler pioneer.' },
});
const { values, meta, isDirty } = form;
</script>

<template>
  <div class="demo-stack max-w-sm">
    <div class="demo-card flex flex-col gap-3 p-4">
      <p class="demo-label">
        Profile (fields read context, not props)
      </p>
      <ContextField path="username" label="Username" />
      <ContextField path="bio" label="Bio" multiline />
    </div>

    <div class="flex flex-wrap gap-2">
      <span class="demo-badge">
        dirty: {{ isDirty }}
      </span>
      <span class="demo-badge">
        touched: {{ meta.touched }}
      </span>
    </div>

    <div class="rounded-lg border border-border bg-bg-inset p-3 text-xs">
      <p class="demo-label mb-2">
        Shared form values
      </p>
      <dl class="divide-y divide-border font-mono">
        <div class="flex items-center justify-between gap-3 py-1.5">
          <dt class="text-fg-muted">username</dt>
          <dd class="truncate font-medium text-fg">{{ values.username || '""' }}</dd>
        </div>
        <div class="flex items-center justify-between gap-3 py-1.5">
          <dt class="text-fg-muted">bio</dt>
          <dd class="truncate font-medium text-fg">{{ values.bio || '""' }}</dd>
        </div>
      </dl>
    </div>

    <p class="text-center text-xs text-fg-subtle">
      Both inputs are nested children that locate the form via useFormContext().
    </p>
  </div>
</template>
