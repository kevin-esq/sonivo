const { listen, emit } = window.__TAURI__.event;
const screen = window.__TAURI__.window.getCurrentWindow();

listen('lyrics', ({ payload }) => {
  for (const id of ['sung', 'rest', 'next']) document.getElementById(id).textContent = payload[id];
  // A window opened in the middle of a song asks for the current line, once it can hear the answer.
}).then(() => emit('lyrics-ready'));

// Drag to the second monitor, then double-click or F11 to fill it; Escape leaves.
const fill = async (on) => screen.setFullscreen(on ?? !(await screen.isFullscreen()));
addEventListener('contextmenu', (event) => event.preventDefault());
addEventListener('dblclick', () => fill());
addEventListener('keydown', (event) => {
  if (event.key === 'F11') fill();
  if (event.key === 'Escape') fill(false);
});
