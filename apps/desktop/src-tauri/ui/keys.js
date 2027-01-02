// Space plays and pauses, as in any player, unless the focused control already uses it.
function keyAction({ code, target, ctrlKey, altKey, metaKey, repeat }) {
  if (code !== 'Space' || ctrlKey || altKey || metaKey || repeat) return null;
  if (['BUTTON', 'SELECT', 'TEXTAREA'].includes(target.tagName)) return null;
  if (target.tagName === 'INPUT' && target.type !== 'range') return null;
  return 'toggle';
}
