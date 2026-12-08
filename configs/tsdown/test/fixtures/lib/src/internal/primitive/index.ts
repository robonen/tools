import type { SetupContext } from 'vue';
import { h } from 'vue';

export function Primitive(props: { as?: string }, ctx: Omit<SetupContext, 'expose'>) {
  return h(props.as ?? 'div', ctx.attrs, ctx.slots);
}
Primitive.props = { as: String };
