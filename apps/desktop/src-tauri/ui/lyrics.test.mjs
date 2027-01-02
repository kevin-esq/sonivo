import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const { parseLrc, lineAt } = vm.runInNewContext(
  `${readFileSync(new URL('lyrics.js', import.meta.url), 'utf8')};({ parseLrc, lineAt })`,
);
const plain = (value) => JSON.parse(JSON.stringify(value));

test('parses timestamps, repeated lines and the offset tag', () => {
  const lines = parseLrc('﻿[ti:Demo]\r\n[offset:500]\r\n[00:10.50]one\r\n[00:20][01:05.250]chorus\r\nnot timed\r\n');
  // A positive offset shows the words earlier.
  assert.deepEqual(plain(lines), [
    { time: 10, text: 'one' },
    { time: 19.5, text: 'chorus' },
    { time: 64.75, text: 'chorus' },
  ]);
});

test('finds the line being sung', () => {
  const lines = parseLrc('[00:05]a\n[00:08]b');
  assert.equal(lineAt(lines, 4.9), -1);
  assert.equal(lineAt(lines, 5), 0);
  assert.equal(lineAt(lines, 60), 1);
});
