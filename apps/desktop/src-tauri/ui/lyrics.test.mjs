import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import vm from 'node:vm';

const { parseLrc, lineAt, sungParts } = vm.runInNewContext(
  `${readFileSync(new URL('lyrics.js', import.meta.url), 'utf8')};({ parseLrc, lineAt, sungParts })`,
);
const plain = (value) => JSON.parse(JSON.stringify(value));

test('parses timestamps, repeated lines and the offset tag', () => {
  const lines = parseLrc('﻿[ti:Demo]\r\n[offset:500]\r\n[00:10.50]one\r\n[00:20][01:05.250]chorus\r\nnot timed\r\n');
  // A positive offset shows the words earlier.
  assert.deepEqual(plain(lines.map(({ time, text }) => ({ time, text }))), [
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

test('splits a word-timed line into the sung and the pending part', () => {
  const [line] = parseLrc('[offset:1000]\n[00:11.00]<00:11.00>one <00:13.00>two <00:15.00>three');
  assert.equal(line.text, 'one two three');
  assert.deepEqual(plain(sungParts(line, 10)), ['one ', 'two three']);
  assert.deepEqual(plain(sungParts(line, 14)), ['one two three', '']);
  // A line without word stamps is sung as a whole.
  assert.deepEqual(plain(sungParts(parseLrc('[00:01]plain line')[0], 1)), ['plain line', '']);
  assert.deepEqual(plain(sungParts(undefined, 1)), ['', '']);
});

test('keeps unstamped words and moves word times with each repeated line', () => {
  const [first, again] = parseLrc('[00:10][00:40]Oh <00:11.00>yes');
  assert.equal(first.text, 'Oh yes');
  assert.deepEqual(plain(sungParts(first, 10)), ['Oh ', 'yes']);
  assert.deepEqual(plain(sungParts(again, 40)), ['Oh ', 'yes']);
  assert.deepEqual(plain(sungParts(again, 41)), ['Oh yes', '']);
});
