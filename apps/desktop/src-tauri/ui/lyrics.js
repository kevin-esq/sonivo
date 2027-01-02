// LRC: any number of [mm:ss.xx] stamps followed by the words; [offset:ms] moves them all.
function parseLrc(source) {
  const offset = Number(/\[offset:\s*([+-]?\d+)\s*\]/i.exec(source)?.[1] ?? 0) / 1000;
  const lines = [];
  for (const row of source.split(/\r?\n/)) {
    const [, stamps, text] = /^\uFEFF?\s*((?:\[\d+:\d+(?:\.\d+)?\]\s*)+)(.*)$/.exec(row) ?? [];
    for (const [, minutes, seconds] of stamps?.matchAll(/\[(\d+):(\d+(?:\.\d+)?)\]/g) ?? []) {
      lines.push({ time: Math.max(0, minutes * 60 + Number(seconds) - offset), text: text.trim() });
    }
  }
  return lines.sort((a, b) => a.time - b.time);
}

/** Index of the line at `seconds`, or -1 before the first one. */
function lineAt(lines, seconds) {
  return lines.findLastIndex((line) => line.time <= seconds);
}
