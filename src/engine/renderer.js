import { BASE_HEIGHT, BASE_WIDTH } from './utils.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.ctx.imageSmoothingEnabled = false;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }
  resize() {
    const scale = Math.floor(Math.min(window.innerWidth / BASE_WIDTH, window.innerHeight / BASE_HEIGHT)) || 1;
    this.canvas.style.width = `${BASE_WIDTH * scale}px`;
    this.canvas.style.height = `${BASE_HEIGHT * scale}px`;
  }
  clear(color = '#081018') {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
  }
  panel(x, y, w, h, title = '') {
    const c = this.ctx;
    c.fillStyle = 'rgba(6,10,18,0.85)';
    c.fillRect(x, y, w, h);
    c.strokeStyle = '#9db6ff';
    c.strokeRect(x, y, w, h);
    if (title) {
      c.fillStyle = '#d6e0ff';
      c.font = '8px monospace';
      c.fillText(title, x + 4, y + 9);
    }
  }
  text(str, x, y, color = '#d6e0ff') {
    this.ctx.fillStyle = color;
    this.ctx.font = '8px monospace';
    this.ctx.fillText(str, x, y);
  }
}
