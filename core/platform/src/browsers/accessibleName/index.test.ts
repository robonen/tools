import { afterEach, describe, expect, it } from 'vitest';
import { getAccessibleName, getVisibleText } from '.';

const html = (markup: string) => {
  document.body.innerHTML = markup;
  return document.body;
};

describe(getVisibleText, () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('collapses whitespace and skips hidden parts and controls', () => {
    const root = html(`<div id="x">  Save <span aria-hidden="true">icon</span>
      <b>changes</b><span hidden>nope</span><input value="field"><span style="display:none">gone</span></div>`);
    expect(getVisibleText(root.querySelector('#x')!)).toBe('Save changes');
  });
});

describe(getAccessibleName, () => {
  afterEach(() => {
    document.body.innerHTML = '';
  });

  it('prefers aria-labelledby, joining several ids', () => {
    html('<span id="a">Billing</span><span id="b" aria-label="Auto renew"></span><button aria-labelledby="a b" aria-label="no">x</button>');
    expect(getAccessibleName(document.querySelector('button')!)).toBe('Billing Auto renew');
  });

  it('uses aria-label next', () => {
    html('<button aria-label="Close">×</button>');
    expect(getAccessibleName(document.querySelector('button')!)).toBe('Close');
  });

  it('uses associated and wrapping labels', () => {
    html('<label for="n">Display name</label><input id="n"><label>Email <input id="e"></label>');
    expect(getAccessibleName(document.getElementById('n')!)).toBe('Display name');
    expect(getAccessibleName(document.getElementById('e')!)).toBe('Email');
  });

  it('names buttons and name-from-content roles by their text', () => {
    html('<button>  Save  </button><div role="switch"><span>Dark mode</span></div><div>plain</div>');
    expect(getAccessibleName(document.querySelector('button')!)).toBe('Save');
    expect(getAccessibleName(document.querySelector('[role=switch]')!)).toBe('Dark mode');
    expect(getAccessibleName(document.querySelector('div:not([role])')!)).toBe('');
  });

  it('uses the value of input buttons, alt of images and the legend of fieldsets', () => {
    html('<input type="submit" value="Send"><img alt="Logo"><fieldset><legend>Notifications</legend></fieldset>');
    expect(getAccessibleName(document.querySelector('input')!)).toBe('Send');
    expect(getAccessibleName(document.querySelector('img')!)).toBe('Logo');
    expect(getAccessibleName(document.querySelector('fieldset')!)).toBe('Notifications');
  });

  it('falls back to title, then placeholder', () => {
    html('<input title="Search the docs"><input placeholder="Search">');
    const [a, b] = document.querySelectorAll('input');
    expect(getAccessibleName(a!)).toBe('Search the docs');
    expect(getAccessibleName(b!)).toBe('Search');
  });

  it('resolves aria-labelledby inside a shadow root', () => {
    const host = html('<div id="host"></div>').querySelector('#host')!;
    const shadow = host.attachShadow({ mode: 'open' });
    shadow.innerHTML = '<span id="l">Inside</span><button aria-labelledby="l"></button>';
    expect(getAccessibleName(shadow.querySelector('button')!)).toBe('Inside');
  });
});
