const keyMap = {
  ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right',
  w: 'up', a: 'left', s: 'down', d: 'right',
  e: 'interact', i: 'inventory', q: 'questlog', Escape: 'escape'
};

export class Input {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    window.addEventListener('keydown', (e) => {
      const k = (typeof e.key === 'string') ? e.key.toLowerCase() : '';
      const key = keyMap[e.key] || keyMap[k];
      if (!key) return;
      e.preventDefault();
      if (!this.held.has(key)) this.pressed.add(key);
      this.held.add(key);
    });
    window.addEventListener('keyup', (e) => {
      const k = (typeof e.key === 'string') ? e.key.toLowerCase() : '';
      const key = keyMap[e.key] || keyMap[k];
      if (key) this.held.delete(key);
    });
  }
  isHeld(k) { return this.held.has(k); }
  wasPressed(k) { return this.pressed.has(k); }
  endFrame() { this.pressed.clear(); }
}
