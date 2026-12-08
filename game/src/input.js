// Keyboard and mouse input, kept in one place. The game reads this each frame:
// a movement vector, whether sprint is held, and a queue of kick requests
// (Space, or a mouse click that also carries the pitch point that was clicked).
export class Input {
  constructor(canvas, toPitch) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, inside: false };
    this.kickQueue = [];
    this.anyKeyQueue = [];
    this.toPitch = toPitch;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) {
        this.keys.add(e.key.length === 1 ? e.key.toLowerCase() : e.key);
        this.anyKeyQueue.push(e.key);
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key);
    });
    window.addEventListener('blur', () => this.keys.clear());
    canvas.addEventListener('mousemove', (e) => {
      const p = this.toPitch(e.clientX, e.clientY);
      this.mouse.x = p.x; this.mouse.y = p.y; this.mouse.inside = true;
    });
    canvas.addEventListener('mousedown', (e) => {
      const p = this.toPitch(e.clientX, e.clientY);
      this.mouse.x = p.x; this.mouse.y = p.y;
      this.kickQueue.push({ x: p.x, y: p.y, mouse: true });
      this.anyKeyQueue.push('click');
    });
  }

  // -1..1 movement vector from WASD or the arrow keys.
  moveVector() {
    let x = 0, y = 0;
    if (this.keys.has('a') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('w') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('s') || this.keys.has('ArrowDown')) y += 1;
    if (x !== 0 && y !== 0) { x *= Math.SQRT1_2; y *= Math.SQRT1_2; }
    return { x, y };
  }

  get sprint() {
    return this.keys.has('Shift');
  }

  // True once per Space press; the queue is drained by the game loop.
  takeKicks() {
    const out = this.kickQueue;
    this.kickQueue = [];
    if (this.keys.has(' ')) {
      this.keys.delete(' ');
      out.push({ x: this.mouse.x, y: this.mouse.y, mouse: this.mouse.inside });
    }
    return out;
  }

  takeAnyKey() {
    const out = this.anyKeyQueue;
    this.anyKeyQueue = [];
    return out;
  }
}
