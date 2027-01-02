const { listen, emit } = window.__TAURI__.event;
const screen = window.__TAURI__.window.getCurrentWindow();

listen('lyrics', ({ payload }) => {
  document.getElementById('now').textContent = payload.now;
  document.getElementById('next').textContent = payload.next;
});
// A window opened in the middle of a song asks for the current line.
emit('lyrics-ready');

// Drag to the second monitor, then double-click or F11 to fill it; Escape leaves.
const fill = async (on) => screen.setFullscreen(on ?? !(await screen.isFullscreen()));
addEventListener('dblclick', () => fill());
addEventListener('keydown', (event) => {
  if (event.key === 'F11') fill();
  if (event.key === 'Escape') fill(false);
});
