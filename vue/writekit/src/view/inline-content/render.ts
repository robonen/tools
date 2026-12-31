import type { Inline, Mark } from '../../model';
import type { Registry } from '../../registry';
import type { DOMOutputSpec } from '../../schema';

/** Attribute marking the filler `<br>` of an empty block (not a real newline). */
export const FILLER_ATTR = 'data-writekit-br-filler';

function markRank(registry: Registry, mark: Mark): number {
  return registry.getMark(mark.type)?.spec.rank ?? 0;
}

function isAttrsObject(value: unknown): value is Record<string, string> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Realize a mark's `toDOM` spec into a wrapper element (content appended later). */
function createWrapper(spec: DOMOutputSpec, markType: string, doc: Document): HTMLElement {
  if (typeof spec === 'string') {
    const el = doc.createElement(spec);
    el.setAttribute('data-mark', markType);
    return el;
  }

  const arr = spec as readonly unknown[];
  const el = doc.createElement(typeof arr[0] === 'string' ? arr[0] : 'span');

  if (arr.length > 1 && isAttrsObject(arr[1])) {
    const attrs = arr[1];
    for (const key in attrs)
      el.setAttribute(key, String(attrs[key]));
  }

  el.setAttribute('data-mark', markType);
  return el;
}

/** Build the innermost content for a run, turning `\n` into hard-break `<br>`. */
function buildInner(text: string, doc: Document): Node {
  if (!text.includes('\n'))
    return doc.createTextNode(text);

  const frag = doc.createDocumentFragment();
  const segments = text.split('\n');

  for (let i = 0; i < segments.length; i++) {
    if (i > 0)
      frag.appendChild(doc.createElement('br'));
    const segment = segments[i]!;
    if (segment.length > 0)
      frag.appendChild(doc.createTextNode(segment));
  }

  return frag;
}

function wrapWithMarks(inner: Node, marks: readonly Mark[], registry: Registry, doc: Document): Node {
  let node = inner;

  for (let i = marks.length - 1; i >= 0; i--) {
    const mark = marks[i]!;
    const def = registry.getMark(mark.type);
    if (!def)
      continue;

    const wrapper = createWrapper(def.spec.toDOM(mark), mark.type, doc);
    wrapper.appendChild(node);
    node = wrapper;
  }

  return node;
}

/**
 * Render inline content into a contenteditable host imperatively (never via
 * Vue's template diff, which would fight the caret). Marks nest by `rank`
 * (lower = outer) for stable, deterministic output. An empty block gets a single
 * filler `<br>` so it has height and a caret target.
 */
export function renderRuns(host: HTMLElement, inline: Inline, registry: Registry): void {
  const doc = host.ownerDocument;
  const frag = doc.createDocumentFragment();
  let total = 0;

  for (let i = 0; i < inline.length; i++) {
    const run = inline[i]!;
    total += run.text.length;
    const inner = buildInner(run.text, doc);
    if (run.marks.length === 0) {
      frag.appendChild(inner);
    }
    else {
      const marks = run.marks.length > 1
        ? [...run.marks].sort((a, b) => markRank(registry, a) - markRank(registry, b))
        : run.marks;
      frag.appendChild(wrapWithMarks(inner, marks, registry, doc));
    }
  }

  if (total === 0) {
    const filler = doc.createElement('br');
    filler.setAttribute(FILLER_ATTR, '');
    frag.appendChild(filler);
  }

  host.replaceChildren(frag);
}
