const { invoke } = window.__TAURI__.core;
const { listen, emit } = window.__TAURI__.event;
const $ = (id) => document.getElementById(id);

let locale = STRINGS[localStorage.getItem('locale')] ? localStorage.getItem('locale') : 'es';
const t = (key) => STRINGS[locale][key];

let session = null; // { names, channels, seconds, mix, lines }
let message = []; // Keys and literals, kept so that a language change can redraw the line.
let dragging = false;

function say(...parts) {
  message = parts;
  $('status').textContent = parts.map((p) => STRINGS[locale][p] ?? p).join(' ');
}

// The back end answers with a code or an English detail; only localized copy is shown.
const fail = (error) => {
  console.error(error);
  say(STRINGS[locale][error] ? error : 'actionFailed');
};

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

// Solo wins over mute, as on a hardware mixer. A fader sends only its own track.
function applyMix(only) {
  const soloed = session.mix.some((m) => m.solo);
  session.mix.forEach((m, track) => {
    if (only !== undefined && track !== only) return;
    const audible = soloed ? m.solo : !m.mute;
    invoke('set_gain', { track, gain: audible ? m.gain : 0 }).catch(fail);
  });
}

function toggle(mix, key, name) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = t(key);
  button.setAttribute('aria-label', `${t(key)}: ${name}`);
  button.setAttribute('aria-pressed', String(mix[key]));
  button.onclick = () => {
    mix[key] = !mix[key];
    button.setAttribute('aria-pressed', String(mix[key]));
    applyMix();
  };
  return button;
}

function outputSelect(mix, track, name) {
  const select = document.createElement('select');
  select.setAttribute('aria-label', `${t('output')}: ${name}`);
  for (let first = 0; first + 2 <= session.channels; first += 2) {
    select.add(new Option(`${t('output')} ${first + 1}-${first + 2}`, first));
  }
  select.value = mix.output;
  select.disabled = select.options.length < 2;
  select.onchange = () => {
    mix.output = Number(select.value);
    invoke('set_output', { track, output: mix.output }).catch(fail);
  };
  return select;
}

function drawTracks() {
  $('tracks').replaceChildren(
    ...(session?.names ?? []).map((name, index) => {
      const mix = session.mix[index];
      const row = document.createElement('div');
      row.className = 'track';
      const title = document.createElement('span');
      title.textContent = name;
      const volume = document.createElement('input');
      Object.assign(volume, { type: 'range', min: 0, max: 1, step: 0.01, value: mix.gain });
      volume.setAttribute('aria-label', `${t('volume')}: ${name}`);
      volume.oninput = () => {
        mix.gain = Number(volume.value);
        applyMix(index);
      };
      row.append(title, volume, toggle(mix, 'mute', name), toggle(mix, 'solo', name), outputSelect(mix, index, name));
      return row;
    }),
  );
}

function translate() {
  document.documentElement.lang = locale;
  for (const element of document.querySelectorAll('[data-t]')) element.textContent = t(element.dataset.t);
  $('seek').setAttribute('aria-label', t('position'));
  drawTracks();
  say(...message);
}

let words = { sung: '', rest: '', next: '' };

// Sends a line to both screens only when it changes, or when a new screen asks for it.
function showLyrics(seconds, force) {
  const lines = session?.lines ?? [];
  const index = lineAt(lines, seconds);
  const [sung, rest] = sungParts(lines[index], seconds);
  const next = lines[index + 1]?.text ?? '';
  if (!force && sung === words.sung && rest === words.rest && next === words.next) return;
  words = { sung, rest, next };
  $('sung').textContent = sung;
  $('rest').textContent = rest;
  $('next').textContent = next;
  emit('lyrics', words);
}

let loading = false;

async function open(path) {
  // One load at a time, so that a slow folder cannot replace a newer one.
  if (loading) return;
  loading = true;
  say('loading');
  try {
    const { names, channels, seconds, lyrics } = await invoke('open_folder', { path });
    const mix = names.map(() => ({ gain: 0.5, mute: false, solo: false, output: 0 }));
    session = { names, channels, seconds, mix, lines: parseLrc(lyrics ?? '') };
    playing = false;
    $('screen').disabled = !session.lines.length;
    showLyrics(0, true);
    Object.assign($('seek'), { max: seconds, value: 0 });
    for (const id of ['play', 'pause', 'restart', 'seek']) $(id).disabled = false;
    drawTracks();
    say(String(names.length), 'tracks');
  } catch (error) {
    // The previous folder, if any, stays loaded.
    fail(STRINGS[locale][error] ? error : 'openFailed');
  } finally {
    loading = false;
  }
}

// One seek at a time: while it runs only the latest target is kept.
let target = null;
let seeking = null;
function seek(seconds) {
  target = seconds;
  seeking ??= (async () => {
    while (target !== null) {
      const next = target;
      target = null;
      await invoke('seek', { seconds: next }).catch(fail);
    }
    seeking = null;
  })();
  return seeking;
}

$('language').value = locale;
$('language').onchange = () => {
  locale = $('language').value;
  localStorage.setItem('locale', locale);
  translate();
};
$('screen').onclick = () => invoke('show_lyrics').catch(fail);
listen('lyrics-ready', () => emit('lyrics', words));
$('open').onsubmit = (event) => {
  event.preventDefault();
  open($('path').value.trim());
};
function pick(path) {
  $('path').value = path;
  open(path);
}
$('browse').onclick = async () => {
  // Null when the person cancels.
  const path = await window.__TAURI__.dialog.open({ directory: true }).catch(fail);
  if (path) pick(path);
};
listen('tauri://drag-drop', ({ payload }) => {
  if (payload.paths.length) pick(payload.paths[0]);
});
let playing = false;
const transport = (command) =>
  invoke(command).then(() => (playing = command === 'play'), fail);
$('play').onclick = () => transport('play');
$('pause').onclick = () => transport('pause');
addEventListener('keydown', (event) => {
  if (!session || !keyAction(event)) return;
  event.preventDefault();
  transport(playing ? 'pause' : 'play');
});
// The webview menu offers Reload, which a desktop app does not.
addEventListener('contextmenu', (event) => {
  if (event.target.type !== 'text') event.preventDefault();
});
$('restart').onclick = () => seek(0);
$('seek').oninput = () => (dragging = true);
$('seek').onchange = async () => {
  await seek(Number($('seek').value));
  dragging = false;
};

let shown = '';
let polling = false;
setInterval(async () => {
  // A seek holds the player: do not pile requests up behind it.
  if (!session || polling) return;
  polling = true;
  const s = await invoke('status').catch(() => null);
  polling = false;
  if (!s) return;
  if (s.finished) playing = false;
  // A seek may have moved the stream to another default device.
  if (s.channels !== session.channels) {
    session.channels = s.channels;
    for (const mix of session.mix) if (mix.output + 2 > s.channels) mix.output = 0;
    drawTracks();
  }
  if (!dragging) $('seek').value = s.position;
  $('time').textContent = `${clock(s.position)} / ${clock(session.seconds)}`;
  showLyrics(s.position);
  // Only a change overwrites the line, so that errors stay readable.
  const health = [s.starved, s.xruns, s.broken, s.finished, s.deviceError].join();
  if (health === shown) return;
  shown = health;
  if (s.deviceError) return say('deviceError');
  if (!s.starved && !s.xruns && !s.broken && !s.finished) return say(String(session.names.length), 'tracks');
  say(
    'starved', `${s.starved} · xruns: ${s.xruns}`,
    ...(s.broken ? ['·', 'broken', String(s.broken)] : []),
    ...(s.finished ? ['·', 'ended'] : []),
  );
}, 100);

translate();
