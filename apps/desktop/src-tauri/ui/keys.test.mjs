import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const keys = new Function(`${readFileSync(new URL('keys.js', import.meta.url), 'utf8')}; return { keyAction };`)();
const press = (target, more) => keys.keyAction({ code: 'Space', target, ...more });

test('space toggles playback except where the control already uses it', () => {
  assert.equal(press({ tagName: 'BODY' }), 'toggle');
  assert.equal(press({ tagName: 'INPUT', type: 'range' }), 'toggle');
  assert.equal(press({ tagName: 'INPUT', type: 'text' }), null);
  assert.equal(press({ tagName: 'BUTTON' }), null);
  assert.equal(press({ tagName: 'SELECT' }), null);
  assert.equal(press({ tagName: 'BODY' }, { ctrlKey: true }), null);
  assert.equal(press({ tagName: 'BODY' }, { repeat: true }), null);
  assert.equal(keys.keyAction({ code: 'KeyA', target: { tagName: 'BODY' } }), null);
});
