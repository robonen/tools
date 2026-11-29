import { describe, expect, it } from 'vitest';
import { get } from '../../collections';
import { compileTemplate, templateObject } from '.';

// The regex-based implementation the scanner replaced, kept as the reference.
function reference(template: string, args: Record<string, unknown>, fallback?: string | ((key: string) => string)): string {
  return template.replaceAll(/\{([^{}]+)\}/g, (_match, raw: string) => {
    const key = raw.trim();
    const value = get(args, key);

    if (value !== null && value !== undefined && typeof value !== 'function')
      return String(value);

    return typeof fallback === 'function' ? fallback(key) : (fallback ?? '');
  });
}

const TRICKY = [
  '',
  'plain',
  '{a}',
  '{a}{b}',
  '{{a}',
  '{a}}',
  '{{a}}',
  '{}',
  '{}{a}{}',
  '{ }',
  '{',
  '}',
  'x{',
  '}{a',
  '{a',
  '{{{a}{b}, c',
  '{ a.b }-{c.0}-{\u00A0a\u00A0}',
  'a.{a..b}.{.}',
  '{missing} and {a.b.c.d}',
  'unicode {ключ} ✓ {a}',
  '{ a.b}|{a.b }|{\ta.b\n}',
  '{constructor}|{toString}|{a.hasOwnProperty}|{s.length}|{c.length}',
];

const ARGS = { a: { b: 'B' }, b: 2, c: ['C'], s: 'str', ключ: 'K', '': 'E' };

describe('templateObject', () => {
  it('replace an indexed array placeholder', () => {
    const template = 'Hello, {names.0}!';
    const args = { names: ['John'] };
    const result = templateObject(template, args);
    expect(result).toBe('Hello, John!');
  });

  it('replace a simple key placeholder', () => {
    const template = 'Hello, {name}!';
    const args = { name: 'John' };
    const result = templateObject(template, args);
    expect(result).toBe('Hello, John!');
  });

  it('replace template placeholders with fallback value if corresponding value is undefined', () => {
    const template = 'Hello, {name}!';
    const args = { age: 25 };
    const fallback = 'Guest';
    const result = templateObject(template, args, fallback);
    expect(result).toBe('Hello, Guest!');
  });

  it(' replace template placeholders with fallback value returned by fallback function if corresponding value is undefined', () => {
    const template = 'Hello, {name}!';
    const args = { age: 25 };
    const fallback = (key: string) => `Unknown ${key}`;
    const result = templateObject(template, args, fallback);
    expect(result).toBe('Hello, Unknown name!');
  });

  it('replace template placeholders with nested values from args', () => {
    const result = templateObject('Hello {{user.name}, your address {user.addresses.0.street}', {
      user: {
        name: 'John Doe',
        addresses: [
          { street: '123 Main St', city: 'Springfield' },
          { street: '456 Elm St', city: 'Shelbyville' },
        ],
      },
    });

    expect(result).toBe('Hello {John Doe, your address 123 Main St');
  });

  it('replace a missing placeholder with an empty string by default', () => {
    expect(templateObject('Hello, {name}!', {})).toBe('Hello, !');
  });

  it('render falsy-but-present values (0, false, empty string)', () => {
    expect(templateObject('count: {n}', { n: 0 })).toBe('count: 0');
    expect(templateObject('flag: {b}', { b: false })).toBe('flag: false');
    expect(templateObject('s:{s}.', { s: '' })).toBe('s:.');
  });

  it('trim whitespace inside the braces', () => {
    expect(templateObject('Hi { name }!', { name: 'Jo' })).toBe('Hi Jo!');
  });

  it('leave a template without placeholders untouched', () => {
    expect(templateObject('no placeholders here', {})).toBe('no placeholders here');
    expect(templateObject('', {})).toBe('');
  });

  it('pass the trimmed key to the fallback factory', () => {
    expect(templateObject('Hi { name }!', {}, key => `<${key}>`)).toBe('Hi <name>!');
  });

  it('fall back for function values instead of printing their source', () => {
    expect(templateObject('{constructor}', {}, 'F')).toBe('F');
    expect(templateObject('{fn}', { fn: () => 1 })).toBe('');
  });

  it('match the regex semantics on unbalanced and empty braces', () => {
    const args = ARGS;

    for (const template of TRICKY) {
      expect(templateObject(template, args), template).toBe(reference(template, args));
      expect(templateObject(template, {}, k => `<${k}>`), template).toBe(reference(template, {}, k => `<${k}>`));
    }
  });
});

describe('compileTemplate', () => {
  it('render the same result as templateObject', () => {
    const args = ARGS;

    for (const template of TRICKY) {
      const render = compileTemplate(template);

      expect(render(args), template).toBe(templateObject(template, args));
      expect(render({}, 'F'), template).toBe(templateObject(template, {}, 'F'));
      expect(render({}, k => `<${k}>`), template).toBe(templateObject(template, {}, k => `<${k}>`));
    }
  });

  it('render a compiled template many times with different args', () => {
    const greet = compileTemplate('Hello, {user.name}! You have {count} new messages.');

    expect(greet({ user: { name: 'John' }, count: 3 })).toBe('Hello, John! You have 3 new messages.');
    expect(greet({ user: { name: 'Jane' }, count: 0 })).toBe('Hello, Jane! You have 0 new messages.');
    expect(greet({}, '?')).toBe('Hello, ?! You have ? new messages.');
  });

  it('stop walking a path at null or undefined', () => {
    const render = compileTemplate('{a.b.c}');

    // Runtime data may carry null even though the types forbid it.
    expect(render(JSON.parse('{"a":null}'), 'F')).toBe('F');
    expect(render({ a: { b: undefined } }, 'F')).toBe('F');
    expect(render({ a: { b: { c: false } } })).toBe('false');
  });

  it('return the template itself when it has no placeholders', () => {
    expect(compileTemplate('no placeholders')({})).toBe('no placeholders');
  });
});
