import { getAccessibleName, getVisibleText } from '@robonen/platform/browsers';

// The marks an app puts on its markup to set what an agent may do.
export const HIDDEN_MARK = 'data-agent-hidden';
export const SECRET_MARK = 'data-agent-secret';
export const CONFIRM_MARK = 'data-agent-confirm';
export const SECTION_MARK = 'data-agent-section';

const SECRET_AUTOCOMPLETE = /\b(?:cc-[\w-]+|current-password|new-password|one-time-code)\b/;
const ROW_SELECTOR = 'tr, li, [role="row"], [role="listitem"], [data-agent-row]';
const SECTION_SELECTOR = `fieldset, details, section, aside, nav, form, [role="group"], [role="region"], [role="tabpanel"], [role="dialog"], [role="alertdialog"], [${SECTION_MARK}]`;

/** Never shown to the agent: inside `data-agent-hidden`. */
export function isHiddenFromAgent(el: Element): boolean {
  return el.closest(`[${HIDDEN_MARK}]`) !== null;
}

/** A person can't reach it now: inert, or hidden from assistive technology (behind a modal). */
export function isUnreachable(el: Element): boolean {
  return el.closest('[inert], [aria-hidden="true"]') !== null;
}

/** Its value must never reach the agent. */
export function isSecret(el: Element): boolean {
  if (el.closest(`[${SECRET_MARK}]`))
    return true;

  if (el.localName !== 'input')
    return false;

  const input = el as HTMLInputElement;
  return input.type === 'password' || SECRET_AUTOCOMPLETE.test(input.autocomplete);
}

/** What `data-agent-confirm` on the element or an ancestor says the change does. */
export function confirmOf(el: Element): string | undefined {
  const marked = el.closest(`[${CONFIRM_MARK}]`);
  return marked ? marked.getAttribute(CONFIRM_MARK) || 'This change needs a person.' : undefined;
}

export function labelOf(el: Element): string | undefined {
  return getAccessibleName(el) || undefined;
}

/** The text of the row the element sits in, without its own text. */
export function rowOf(el: Element): string | undefined {
  const row = el.parentElement?.closest(ROW_SELECTOR);

  if (!row)
    return undefined;

  // The row's visible text, leaving out the element itself and other controls.
  let text = '';
  const walk = (node: Node) => {
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (child === el)
        continue;

      if (child.nodeType === 3) {
        text += child.textContent;
      }
      else if (child.nodeType === 1) {
        const element = child as Element;

        if (element.getAttribute('aria-hidden') === 'true' || element.hasAttribute('hidden') || element.matches('input, textarea, select, button, [role="button"], script, style, template'))
          continue;

        text += ' ';
        walk(element);
        text += ' ';
      }
    }
  };

  walk(row);
  return text.replaceAll(/\s+/g, ' ').trim() || undefined;
}

/** The names of the labelled regions around the element, outermost first. */
export function sectionsOf(el: Element): string[] {
  const names: string[] = [];

  for (let node = el.parentElement?.closest(SECTION_SELECTOR); node; node = node.parentElement?.closest(SECTION_SELECTOR)) {
    const name = node.getAttribute(SECTION_MARK)
      || (node.localName === 'details' ? getVisibleText(node.querySelector(':scope > summary') ?? node) : getAccessibleName(node));

    if (name)
      names.unshift(name);
  }

  return names;
}

/** Buttons a person can press inside the elements, with their names. */
export function buttonsIn(elements: readonly Element[]): Array<{ name: string; el: HTMLElement }> {
  const out: Array<{ name: string; el: HTMLElement }> = [];

  for (const container of elements) {
    for (const el of container.querySelectorAll<HTMLElement>('button, [role="button"], [role="menuitem"], [role="menuitemcheckbox"], [role="menuitemradio"], input[type="submit"], input[type="button"]')) {
      if (isHiddenFromAgent(el) || isUnreachable(el))
        continue;

      const name = getAccessibleName(el);

      if (name)
        out.push({ name, el });
    }
  }

  return out;
}

/** Headings and descriptions an element shows, like a dialog's title. */
export function textIn(el: Element): string[] {
  const parts = el.querySelectorAll('h1, h2, h3, h4, h5, h6, [role="heading"], p');
  return [...parts].map(getVisibleText).filter(Boolean);
}

/** Sets a native field's value the way typing does, so `v-model` and listeners hear it. */
export function setNativeValue(el: HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement, value: string): void {
  const proto = Object.getPrototypeOf(el) as object;
  const setter = Object.getOwnPropertyDescriptor(proto, 'value')?.set;

  if (setter)
    setter.call(el, value);
  else
    el.value = value;

  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

/** Sorts elements into document order. */
export function byDocumentOrder(a: Element | null | undefined, b: Element | null | undefined): number {
  if (!a || !b || a === b)
    return 0;

  return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;
}
