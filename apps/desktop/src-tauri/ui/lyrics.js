// LRC: any number of [mm:ss.xx] stamps followed by the words; [offset:ms] moves them all.
// Enhanced LRC also stamps words inside the line as <mm:ss.xx>.
function parseLrc(source) {
  const offset = Number(/\[offset:\s*([+-]?\d+)\s*\]/i.exec(source)?.[1] ?? 0) / 1000;
  const lines = [];
  for (const row of source.split(/\r?\n/)) {
    const [, stamps, text] = /^\uFEFF?\s*((?:\[\d+:\d+(?:\.\d+)?\]\s*)+)(.*)$/.exec(row) ?? [];
    const times = [...(stamps?.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g) ?? [])].map(
      ([, minutes, seconds]) => minutes * 60 + Number(seconds),
    );
    for (const start of times) {
      // Word stamps are written for the first time stamp; repeats move by the same distance.
      const words = [...text.matchAll(/<(\d+):(\d+(?:\.\d+)?)>([^<]*)/g)].map(([, m, s, word]) => ({
        time: Math.max(0, m * 60 + Number(s) + start - times[0] - offset),
        text: word,
      }));
      const time = Math.max(0, start - offset);
      const prefix = text.split('<')[0];
      if (words.length && prefix) words.unshift({ time, text: prefix });
      lines.push({ time, text: text.replace(/<\d+:\d+(?:\.\d+)?>/g, '').trim(), words });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

/** Index of the line at `seconds`, or -1 before the first one. */
function lineAt(lines, seconds) {
  return lines.findLastIndex((line) => line.time <= seconds);
}

/** The part of a line already sung at `seconds`, and the rest. */
function sungParts(line, seconds) {
  if (!line) return ['', ''];
  if (!line.words.length) return [line.text, ''];
  const join = (words) => words.map((word) => word.text).join('');
  const next = line.words.findIndex((word) => word.time > seconds);
  const cut = next < 0 ? line.words.length : next;
  return [join(line.words.slice(0, cut)).trimStart(), join(line.words.slice(cut)).trimEnd()];
}
