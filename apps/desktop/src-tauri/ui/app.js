const { invoke } = window.__TAURI__.core;
const $ = (id) => document.getElementById(id);
const say = (text) => ($('status').textContent = text);
let tracks = [];
let shown = 0; // Only new positions overwrite the status, so errors stay readable.

// Solo wins over mute, as on a hardware mixer.
function applyMix() {
  const soloed = tracks.some((t) => t.solo);
  tracks.forEach((t, track) => {
    const audible = soloed ? t.solo : !t.mute;
    invoke('set_gain', { track, gain: audible ? t.gain : 0 }).catch(say);
  });
}

function toggle(track, key, label, name) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = label;
  button.setAttribute('aria-label', `${label}: ${name}`);
  button.setAttribute('aria-pressed', 'false');
  button.onclick = () => {
    track[key] = !track[key];
    button.setAttribute('aria-pressed', String(track[key]));
    applyMix();
  };
  return button;
}

$('open').onsubmit = async (event) => {
  event.preventDefault();
  say('Cargando…');
  try {
    const names = await invoke('open_folder', { path: $('path').value.trim() });
    tracks = names.map(() => ({ gain: 0.5, mute: false, solo: false }));
    $('tracks').replaceChildren(
      ...names.map((name, index) => {
        const row = document.createElement('div');
        row.className = 'track';
        const title = document.createElement('span');
        title.textContent = name;
        const volume = document.createElement('input');
        Object.assign(volume, { type: 'range', min: 0, max: 1, step: 0.01, value: 0.5 });
        volume.setAttribute('aria-label', `Volumen: ${name}`);
        volume.oninput = () => {
          tracks[index].gain = Number(volume.value);
          applyMix();
        };
        row.append(title, volume, toggle(tracks[index], 'mute', 'Silencio', name), toggle(tracks[index], 'solo', 'Solo', name));
        return row;
      }),
    );
    $('play').disabled = $('pause').disabled = false;
    say(`${names.length} pistas`);
  } catch (error) {
    say(String(error));
  }
};

$('play').onclick = () => invoke('play').catch(say);
$('pause').onclick = () => invoke('pause').catch(say);

setInterval(async () => {
  if (!tracks.length) return;
  const s = await invoke('status').catch(() => null);
  if (s && s.seconds !== shown) {
    shown = s.seconds;
    say(`${s.seconds.toFixed(1)} s · bloques sin datos: ${s.starved} · xruns: ${s.xruns}${s.broken ? ` · pistas con error: ${s.broken}` : ''}${s.finished ? ' · fin' : ''}`);
  }
}, 250);
