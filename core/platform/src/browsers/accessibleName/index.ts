const WHITESPACE = /\s+/g;

function normalize(text: string): string {
  return text.replaceAll(WHITESPACE, ' ').trim();
}

function isHiddenFromAll(el: Element): boolean {
  return el.getAttribute('aria-hidden') === 'true'
    || el.hasAttribute('hidden')
    || (el instanceof HTMLElement && el.style.display === 'none');
}

function byId(el: Element, id: string): Element | null {
  const root = el.getRootNode() as Document | ShadowRoot;
  return root.getElementById?.(id) ?? el.ownerDocument.getElementById(id);
}

/**
 * @name getVisibleText
 * @category Browsers
 * @description The text a person reads in an element: its text content with
 * whitespace collapsed, leaving out descendants hidden from everyone
 * (`aria-hidden="true"`, `hidden`, `display: none`) and form controls, whose
 * text is their value rather than a label.
 *
 * @param {Element} el The element to read
 * @returns {string} The visible text, trimmed
 *
 * @example
 * getVisibleText(button); // 'Save changes'
 *
 * @since 0.0.6
 */
export function getVisibleText(el: Element): string {
  let out = '';

  const walk = (node: Node) => {
    for (let child = node.firstChild; child; child = child.nextSibling) {
      if (child.nodeType === 3) {
        out += child.textContent;
      }
      else if (child.nodeType === 1) {
        const element = child as Element;

        if (isHiddenFromAll(element) || element.matches('input, textarea, select, script, style, template'))
          continue;

        out += ' ';
        walk(element);
        out += ' ';
      }
    }
  };

  walk(el);
  return normalize(out);
}

/**
 * @name getAccessibleName
 * @category Browsers
 * @description The accessible name of an element, following the order of the
 * WAI-ARIA name computation for the common cases: `aria-labelledby`,
 * `aria-label`, associated `<label>`s, `alt`, the button value, the text of
 * buttons, links and other name-from-content roles, then `title` and
 * `placeholder`. Elements are looked up in the element's own root, so it works
 * inside Shadow DOM.
 *
 * @param {Element} el The element to name
 * @returns {string} The name, or `''` when it has none
 *
 * @example
 * getAccessibleName(input); // 'Display name', from <label for="name">Display name</label>
 *
 * @since 0.0.6
 */
export function getAccessibleName(el: Element): string {
  const labelledBy = el.getAttribute('aria-labelledby');

  if (labelledBy) {
    const name = normalize(labelledBy.split(WHITESPACE)
      .map(id => byId(el, id))
      .map(ref => (ref ? ref.getAttribute('aria-label') ?? getVisibleText(ref) : ''))
      .join(' '));

    if (name)
      return name;
  }

  const ariaLabel = normalize(el.getAttribute('aria-label') ?? '');

  if (ariaLabel)
    return ariaLabel;

  const labels = (el as HTMLInputElement).labels;

  if (labels && labels.length > 0) {
    const name = normalize([...labels].map(getVisibleText).join(' '));

    if (name)
      return name;
  }

  const alt = el.getAttribute('alt');

  if (alt && (el.localName === 'img' || el.localName === 'area' || (el.localName === 'input' && (el as HTMLInputElement).type === 'image')))
    return normalize(alt);

  if (el.localName === 'input' && ['button', 'submit', 'reset'].includes((el as HTMLInputElement).type)) {
    const value = normalize((el as HTMLInputElement).value);

    if (value)
      return value;
  }

  if (el.localName === 'fieldset') {
    const legend = el.querySelector(':scope > legend');

    if (legend)
      return getVisibleText(legend);
  }

  const role = el.getAttribute('role');
  const nameFromContent = ['button', 'a', 'summary', 'label', 'legend', 'option', 'th', 'td', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6'].includes(el.localName)
    || (role !== null && ['button', 'link', 'tab', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'option', 'switch', 'checkbox', 'radio', 'treeitem', 'heading', 'cell', 'columnheader', 'rowheader', 'tooltip'].includes(role));

  if (nameFromContent) {
    const text = getVisibleText(el);

    if (text)
      return text;
  }

  return normalize(el.getAttribute('title') ?? el.getAttribute('placeholder') ?? '');
}
