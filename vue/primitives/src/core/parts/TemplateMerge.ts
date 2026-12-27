import type { SetupContext, VNode } from 'vue';
import type { PartBindings } from './types';
import { Comment, Fragment, cloneVNode } from 'vue';
import { mergeOntoElement } from './mergeOntoElement';

type FunctionalContext = Omit<SetupContext, 'expose'>;

const FULL_PROPS = 16;

function firstElement(nodes: VNode[]): VNode | null {
  for (const node of nodes) {
    if (node.type === Comment)
      continue;

    if (node.type === Fragment) {
      const inner = Array.isArray(node.children) ? firstElement(node.children as VNode[]) : null;

      if (inner)
        return inner;

      continue;
    }

    return node;
  }

  return null;
}

export interface TemplateMergeProps {
  part: PartBindings;
}

/**
 * VDOM `as="template"`: renders the default slot and merges the part onto its
 * first element with `mergeOntoElement` (the element's own attributes win).
 * Always merges, on the server and the client alike, so hydration matches; the
 * scoped-slot form (`v-bind="props"`) is deduplicated, not detected.
 *
 * Separate from `Primitive`'s own `as="template"`, which lets the part win.
 */
export function TemplateMerge(props: TemplateMergeProps, ctx: FunctionalContext) {
  const raw = ctx.slots.default?.() ?? [];
  const child = firstElement(raw);

  if (!child)
    return raw;

  // Text, static content, or a Vapor slot rendered on the server: there is no
  // element vnode to merge onto.
  if (typeof child.type === 'symbol') {
    if (__DEV__)
      console.warn('[primitives] as="template" needs a single element in the slot; bind `v-bind="props" :ref="props.ref"` when the slot content comes from a Vapor component.');

    return raw;
  }

  const cloned = cloneVNode(child, props.part.ref ? { ref: props.part.ref as never } : null, true);
  cloned.props = mergeOntoElement(props.part, child.props);
  cloned.patchFlag |= FULL_PROPS;
  // Internal VNode field, not in the public type: full props replace the per-key patch list.
  (cloned as typeof cloned & { dynamicProps: string[] | null }).dynamicProps = null;

  return cloned;
}

TemplateMerge.inheritAttrs = false;
TemplateMerge.props = { part: { type: Object, required: true } };
