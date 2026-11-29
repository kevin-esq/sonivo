import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const spanishCandidates = [
  /[áéíóúüñ¿¡]/iu,
  /\b(?:el|ella|ellas|ellos|está|están|esto|estos|esta|estas|hay|hace|hacen|hacia|hasta|ningún|ninguna|ninguno|para|pero|porque|puede|pueden|según|también|tiene|tienen|todavía|usuario|usuarios|grupo|grupos|evidencia|hallazgo|seguridad|revisión|conclusión|pendiente|cambio|desarrollo|configuración|pruebas|método|carpeta|archivos|propietario|facturación|añadir|añade|debe|deben|mantiene|conserva|incluye|permite|requiere|antes|después|durante|fuera|dentro|siguiente|actual|actuales|correcto|correcta|incorrecto|incorrecta|riesgo|riesgos|alcance|decisión|decisiones|documentación|traducción|traducciones|contenido|texto|línea|líneas|búsqueda|lectura|escritura|prueba|ejecutar|ejecución|código|datos|clave|claves|ruta|rutas|respuesta|respuestas|solicitud|solicitudes|solamente|únicamente|válido|válida|inválido|inválida)\b/iu,
];

export function isEligibleMarkdown(filePath) {
  const normalized = filePath.replaceAll('\\', '/').replace(/^\.\//u, '');
  if (!/\.md$/iu.test(normalized)) return false;
  if (/(?:^|\/)(?:fixtures|testdata)(?:\/|$)/iu.test(normalized)) return false;
  if (/(?:^|\/)i18n\/locales(?:\/|$)/iu.test(normalized)) return false;
  if (/(?:^|\/)(?:Localizable\.strings|strings\.xml)$/iu.test(normalized)) return false;
  return true;
}

function stripNonProse(content) {
  const output = [];
  let fence = null;
  let inHtmlComment = false;

  for (const sourceLine of content.split(/\r?\n/u)) {
    const fenceMatch = sourceLine.match(/^\s*(```+|~~~+)/u);
    if (fenceMatch) {
      if (fence === null) fence = fenceMatch[1][0];
      else if (fence === fenceMatch[1][0]) fence = null;
      output.push('');
      continue;
    }
    if (fence !== null) {
      output.push('');
      continue;
    }

    if (/<!--\s*english-doc-check:\s*ignore-line\s*-->/iu.test(sourceLine)) {
      output.push('__ENGLISH_DOC_CHECK_IGNORE_LINE__');
      continue;
    }

    let line = sourceLine;
    if (inHtmlComment) {
      const end = line.indexOf('-->');
      if (end < 0) {
        output.push('');
        continue;
      }
      line = line.slice(end + 3);
      inHtmlComment = false;
    }
    line = line.replace(/<!--[\s\S]*?-->/gu, ' ');
    if (line.includes('<!--')) {
      line = line.slice(0, line.indexOf('<!--'));
      inHtmlComment = true;
    }
    line = line.replace(/`[^`]*`/gu, ' ');
    line = line.replace(/\[[^\]]*\]\([^)]*\)/gu, ' ');
    line = line.replace(/“[^”]*”|„[^“]*“|"[^"]*"/gu, ' ');
    output.push(line);
  }

  return output;
}

export function findSpanishCandidates(content) {
  return stripNonProse(content).flatMap((lineText, index) => {
    if (lineText === '__ENGLISH_DOC_CHECK_IGNORE_LINE__') return [];
    const reasons = spanishCandidates
      .filter((pattern) => pattern.test(lineText))
      .map((pattern) => pattern.source.includes('áéí') ? 'Spanish diacritic' : 'Spanish vocabulary candidate');
    return reasons.length === 0 ? [] : [{ line: index + 1, reason: [...new Set(reasons)].join(', ') }];
  });
}

export function findAddedMarkdownLines(diff) {
  const additions = [];
  let currentPath = null;
  let newLine = 0;

  for (const line of diff.split(/\r?\n/u)) {
    if (line.startsWith('diff --git ')) {
      const match = line.match(/ b\/(.+)$/u);
      currentPath = match?.[1]?.replaceAll('\\', '/') ?? null;
      newLine = 0;
      continue;
    }
    if (line.startsWith('@@ ')) {
      const match = line.match(/\+(\d+)(?:,\d+)?/u);
      newLine = match ? Number(match[1]) : 0;
      continue;
    }
    if (line.startsWith('+++') || line.startsWith('---')) continue;
    if (line.startsWith('+')) {
      if (currentPath && isEligibleMarkdown(currentPath)) {
        additions.push({ file: currentPath, line: newLine, text: line.slice(1) });
      }
      newLine += 1;
      continue;
    }
    if (line.startsWith(' ')) newLine += 1;
  }

  return additions;
}

function main() {
  const repositoryRoot = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim();
  const base = process.env.ENGLISH_DOC_BASE || process.argv[2] || 'origin/develop';
  const diff = execFileSync('git', ['diff', '--no-ext-diff', '--find-renames', '--unified=0', '--diff-filter=AMR', base, '--', '*.md'], {
    cwd: repositoryRoot,
    encoding: 'utf8',
    maxBuffer: 32 * 1024 * 1024,
  });
  const additions = findAddedMarkdownLines(diff);
  let failed = false;

  for (const addition of additions) {
    for (const candidate of findSpanishCandidates(addition.text)) {
      console.error(`${addition.file}:${addition.line}: ${candidate.reason}`);
      failed = true;
    }
  }

  if (failed) {
    console.error('English documentation check found candidate lines in this diff. Review manually; use an `english-doc-check: ignore-line` HTML comment only for a verified false positive.');
    process.exitCode = 1;
    return;
  }

  console.log(`English documentation heuristic: no candidates in ${additions.length} added Markdown lines.`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) main();
