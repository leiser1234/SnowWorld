// Share this file between the tester and a game on the same origin.
// Create one reader per player. Poll every frame with the gamepad or null.
// const restart = SnowRemote.reader();
// if (restart(pad, performance.now(), canRestart).fire) retry();
window.SnowRemote = (() => {
  const holdMs = 600;
  const defaultButton = 9; // Voyee + / Start
  const identity = p => JSON.stringify([p.id, p.mapping, p.buttons.length, p.axes.length]);
  const key = p => 'snowworld.remote.1.' + identity(p);
  const down = b => !!b && (b.pressed || b.value > .5);
  const valid = (p, n) => Number.isInteger(n) && n >= 0 && n < p.buttons.length;
  const session = new Map();

  function binding(p) {
    const k = key(p);
    if (session.has(k)) return session.get(k);
    try {
      const n = JSON.parse(localStorage.getItem(k));
      if (valid(p, n)) return n;
    } catch {}
    return valid(p, defaultButton) ? defaultButton : null;
  }

  function save(p, n) {
    if (n !== null && !valid(p, n)) throw new RangeError('Unknown button');
    const k = key(p);
    try {
      if (n === null) localStorage.removeItem(k);
      else localStorage.setItem(k, JSON.stringify(n));
      session.delete(k);
      return true;
    } catch {
      if (n === null) session.delete(k);
      else session.set(k, n);
      return false;
    }
  }

  function reader(resolve = binding) {
    let device, button, armed = false, start = null, last = 0;
    return function poll(pad, now, enabled = true) {
      const id = pad && pad.index + ':' + identity(pad);
      if (device !== id) {
        device = id;
        button = pad ? resolve(pad) : null;
        armed = false;
      }
      if (pad && resolve !== binding && button !== resolve(pad)) {
        button = resolve(pad);
        armed = false;
      }
      const held = pad && button !== null && down(pad.buttons[button]);
      // Require a release after a menu, interrupted frame sequence or reconnect.
      if (!enabled || !pad || now - last > 250 || now < last) armed = false;
      last = now;
      if (!held && enabled && pad) armed = true;
      if (!held || !armed) start = null;
      else if (start === null) start = now;
      const progress = start === null ? 0 : Math.min(1, (now - start) / holdMs);
      const fire = progress === 1;
      if (fire) armed = false;
      return {button, progress, fire};
    };
  }
  // Browser indices distinguish identical models and may have gaps.
  function connected() {
    try { return Array.from(navigator.getGamepads() || []).filter(p => p && p.connected !== false); }
    catch { return []; }
  }

  function forTurn(pads, player) {
    return pads[player] || pads[0] || null;
  }
  return {identity, binding, save, down, reader, holdMs, defaultButton, connected, forTurn};
})();