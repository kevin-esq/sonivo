import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { findAddedMarkdownLines, findSpanishCandidates, isEligibleMarkdown } from '../check-english-docs.mjs';

const fixture = (name) => fileURLToPath(new URL(`./fixtures/english-doc-check/${name}`, import.meta.url));

test('flags Spanish engineering prose from a fixture', async () => {
  const content = await readFile(fixture('spanish.md'), 'utf8');
  assert.ok(findSpanishCandidates(content).length > 0);
});

test('accepts English prose and ignores quoted/localized examples and reviewed false positives', async () => {
  const content = await readFile(fixture('english.md'), 'utf8');
  assert.deepEqual(findSpanishCandidates(content), []);
});

test('excludes fixture files and localized product content from repository scans', () => {
  assert.equal(isEligibleMarkdown('scripts/tests/fixtures/english-doc-check/spanish.md'), false);
  assert.equal(isEligibleMarkdown('apps/api/tests/Sonivo.Api.Tests/README.md'), true);
  assert.equal(isEligibleMarkdown('apps/web/src/i18n/locales/es.md'), false);
  assert.equal(isEligibleMarkdown('docs/04-delivery/MASTER-PLAN.md'), true);
});

test('returns source line and reason while ignoring code fences', async () => {
  const content = await readFile(fixture('spanish.md'), 'utf8');
  const candidates = findSpanishCandidates(content);
  assert.ok(candidates.every(({ line, reason }) => Number.isInteger(line) && reason.length > 0));
});

test('checks only added Markdown lines and excludes unchanged legacy prose', () => {
  const diff = [
    'diff --git a/docs/example.md b/docs/example.md',
    'index 1111111..2222222 100644',
    '--- a/docs/example.md',
    '+++ b/docs/example.md',
    '@@ -1 +1,2 @@',
    ' existing legacy Spanish sentence',
    '+The new English text is valid.',
    '@@ -5,0 +7 @@',
    '+La nueva frase debe ser detectada.',
    'diff --git a/tests/fixtures/example.md b/tests/fixtures/example.md',
    'new file mode 100644',
    '+++ b/tests/fixtures/example.md',
    '@@ -0,0 +1 @@',
    '+La fixture se excluye.',
  ].join('\n');

  assert.deepEqual(findAddedMarkdownLines(diff), [
    { file: 'docs/example.md', line: 2, text: 'The new English text is valid.' },
    { file: 'docs/example.md', line: 7, text: 'La nueva frase debe ser detectada.' },
  ]);
  assert.ok(findSpanishCandidates(findAddedMarkdownLines(diff)[1].text).length > 0);
});

test('repository diff command scopes the English check to Markdown files', async () => {
  const checker = await readFile(new URL('../check-english-docs.mjs', import.meta.url), 'utf8');
  assert.match(checker, /'--', '\*\.md'\]/u);
  assert.match(checker, /maxBuffer: 32 \* 1024 \* 1024/u);
});
