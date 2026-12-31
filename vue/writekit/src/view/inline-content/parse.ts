import type { Inline, InlineNode, Mark } from '../../model';
import { normalizeInline, normalizeMarks } from '../../model';
import type { Registry } from '../../registry';
import type { CompiledRules } from '../clipboard/rules';
import { compiledRules, matchMarks } from '../clipboard/rules';
import { FILLER_ATTR } from './render';

const ZWSP_CHAR = String.fromCharCode(0x200B);
const ZWSP_RE = new RegExp(ZWSP_CHAR, 'g');
const EMPTY_MARKS: readonly Mark[] = [];

function walk(node: Node, marks: readonly Mark[], out: InlineNode[], rules: CompiledRules): void {
  for (let child = node.firstChild; child; child = child.nextSibling) {
    if (child.nodeType === Node.TEXT_NODE) {
      const raw = child.nodeValue ?? '';
      const text = raw.includes(ZWSP_CHAR) ? raw.replaceAll(ZWSP_RE, '') : raw;
      if (text)
        out.push({ text, marks });
      continue;
    }

    if (child.nodeType !== Node.ELEMENT_NODE)
      continue;

    const el = child as HTMLElement;

    if (el.tagName === 'BR') {
      if (!el.hasAttribute(FILLER_ATTR))
        out.push({ text: '\n', marks }); // hard break
      continue;
    }

    const matched = matchMarks(el, rules);
    const nextMarks = matched.length === 0
      ? marks
      : normalizeMarks(marks.length === 0 ? matched : [...marks, ...matched]);
    walk(el, nextMarks, out, rules);
  }
}

/**
 * Parse a contenteditable host back into normalized inline runs, resolving
 * marks from the registry's `parseDOM` rules. This is the typing path — one
 * block, the DOM writekit painted itself; foreign HTML goes through
 * `view/clipboard`, which also knows about blocks.
 */
export function parseRuns(host: HTMLElement, registry: Registry): Inline {
  const out: InlineNode[] = [];
  walk(host, EMPTY_MARKS, out, compiledRules(registry));
  return normalizeInline(out);
}
