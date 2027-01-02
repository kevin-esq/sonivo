import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const read = (name) => readFileSync(new URL(name, import.meta.url), 'utf8');

test('es, en and pt define every text the screen asks for', () => {
  const strings = vm.runInNewContext(`${read('i18n.js')};STRINGS`);
  const used = [
    ...read('index.html').matchAll(/data-t="(\w+)"/g),
    ...read('app.js').matchAll(/\bt\('(\w+)'/g),
  ].map((match) => match[1]);
  assert.deepEqual(Object.keys(strings), ['es', 'en', 'pt']);
  for (const [locale, texts] of Object.entries(strings)) {
    assert.deepEqual(Object.keys(texts).sort(), Object.keys(strings.es).sort(), locale);
  }
  assert.deepEqual(used.filter((key) => !strings.es[key]), []);
});
