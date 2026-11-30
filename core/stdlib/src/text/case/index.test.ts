import { describe, expect, it } from 'vitest';
import { camelCase, capitalize, kebabCase, pascalCase, snakeCase, words } from '.';

function random(seed: number): () => number {
  return () => {
    seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function randomText(next: () => number): string {
  const alphabet = 'aBcXYz09 _-./ПрЖ中';
  let text = '';

  for (let j = Math.floor(next() * 16); j > 0; j--)
    text += alphabet[Math.floor(next() * alphabet.length)];

  return text;
}

describe('words', () => {
  it('split on separators and case changes', () => {
    expect(words('fooBar_baz-QUX')).toEqual(['foo', 'Bar', 'baz', 'QUX']);
    expect(words('  hello   world  ')).toEqual(['hello', 'world']);
    expect(words('foo.bar/baz')).toEqual(['foo', 'bar', 'baz']);
  });

  it('split an acronym off the next word', () => {
    expect(words('XMLHttpRequest')).toEqual(['XML', 'Http', 'Request']);
    expect(words('getHTTPResponse')).toEqual(['get', 'HTTP', 'Response']);
    expect(words('ABC')).toEqual(['ABC']);
  });

  it('keep digits with the word before them', () => {
    expect(words('v2Beta')).toEqual(['v2', 'Beta']);
    expect(words('HTML5Parser')).toEqual(['HTML5', 'Parser']);
    expect(words('2nd place')).toEqual(['2nd', 'place']);
    expect(words('item42')).toEqual(['item42']);
    expect(words('BC0CB')).toEqual(['BC0CB']);
    expect(words('5Kg')).toEqual(['5', 'Kg']);
  });

  it('keep letters of any script', () => {
    expect(words('приветМир')).toEqual(['привет', 'Мир']);
    expect(words('中文 text')).toEqual(['中文', 'text']);
    expect(words('über-Straße')).toEqual(['über', 'Straße']);
  });

  it('return no words for separators only', () => {
    expect(words('')).toEqual([]);
    expect(words(' -_. ')).toEqual([]);
  });
});

describe('case conversion', () => {
  it('convert to each case', () => {
    expect(camelCase('foo-bar baz')).toBe('fooBarBaz');
    expect(pascalCase('foo-bar baz')).toBe('FooBarBaz');
    expect(kebabCase('fooBar baz')).toBe('foo-bar-baz');
    expect(snakeCase('fooBar baz')).toBe('foo_bar_baz');
  });

  it('lowercase acronyms', () => {
    expect(camelCase('XMLHttpRequest')).toBe('xmlHttpRequest');
    expect(pascalCase('XML_HTTP')).toBe('XmlHttp');
    expect(kebabCase('XMLHttpRequest')).toBe('xml-http-request');
    expect(snakeCase('API_KEY')).toBe('api_key');
  });

  it('return an empty string for no words', () => {
    expect(camelCase('')).toBe('');
    expect(kebabCase('--')).toBe('');
  });

  it('round-trip words that start with two letters through every case', () => {
    const next = random(6);
    // Words start with a cased letter: a joined caseless one can't be split off.
    const letters = 'abcxyzпрж';
    const tail = `${letters}中09`;
    const pick = (from: string) => from[Math.floor(next() * from.length)]!;

    for (let i = 0; i < 5000; i++) {
      const list = Array.from({ length: 1 + Math.floor(next() * 4) }, () => {
        // Two letters first: `Y9` + `Z9` would read as one run of capitals.
        let word = pick(letters) + pick(`${letters}中`);

        for (let j = Math.floor(next() * 4); j > 0; j--)
          word += pick(tail);

        return word;
      });

      // Separated words take any case; joined ones need a capital to split.
      const separator = [' ', '_', '-', '.', '/', ''][Math.floor(next() * 6)]!;
      const text = list.map((word, k) => {
        // A caseless letter before a capital splits the word: `中X` is two words.
        const style = separator === '' ? (k === 0 ? 0 : 1) : Math.floor(next() * (word.includes('中') ? 2 : 3));

        return style === 0 ? word : style === 1 ? capitalize(word) : word.toUpperCase();
      }).join(separator);

      expect(words(text).map(word => word.toLowerCase()), text).toEqual(list);
      expect(kebabCase(text)).toBe(list.join('-'));
      expect(snakeCase(text)).toBe(list.join('_'));
      expect(pascalCase(text)).toBe(list.map(capitalize).join(''));
      expect(camelCase(text)).toBe(list[0] + list.slice(1).map(capitalize).join(''));

      for (const convert of [camelCase, pascalCase, kebabCase, snakeCase]) {
        expect(convert(convert(text))).toBe(convert(text));
        expect(kebabCase(convert(text))).toBe(kebabCase(text));
      }
    }
  });

  it('keep the invariants on any text', () => {
    const next = random(7);

    for (let i = 0; i < 5000; i++) {
      const text = randomText(next);
      const kebab = kebabCase(text);
      const camel = camelCase(text);

      expect(kebabCase(kebab), text).toBe(kebab);
      expect(snakeCase(snakeCase(text))).toBe(snakeCase(text));
      expect(kebab).not.toMatch(/[A-Z_ ]|^-|-$|--/);
      expect(camel).not.toMatch(/^[A-ZПЖ]|[-_ .]/);

      // Single-letter words merge in camelCase (`a b` → `aB`, one acronym), so
      // a second pass may regroup them once, then nothing changes.
      expect(camelCase(camelCase(camel))).toBe(camelCase(camel));
      expect(pascalCase(pascalCase(pascalCase(text)))).toBe(pascalCase(pascalCase(text)));
    }
  });
});

describe('capitalize', () => {
  it('uppercase only the first character', () => {
    expect(capitalize('strict')).toBe('Strict');
    expect(capitalize('fooBar')).toBe('FooBar');
    expect(capitalize('привет')).toBe('Привет');
    expect(capitalize('')).toBe('');
  });
});
