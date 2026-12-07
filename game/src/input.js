export class Input {
  constructor() {
    this.keys = new Set();
    this.pressed = {
      pass: false,
      shoot: false,
      sprint: false
    };
    this.pointer = { x: 0, y: 0, down: false };
    this.canvas = null;
  }

  attach(canvas) {
    this.canvas = canvas;

    window.addEventListener('keydown', (e) => {
      // Prevent scrolling on space / arrows
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'KeyW', 'KeyA', 'KeyS', 'KeyD'].includes(e.code)) {
        if (e.target === document.body || e.target === document.documentElement || e.target === canvas) {
          e.preventDefault();
        }
      }

      this.keys.add(e.code);

      if (e.code === 'Space') {
        this.pressed.pass = true;
      }
      if (e.code === 'KeyJ' || e.code === 'KeyK') {
        this.pressed.shoot = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    canvas.addEventListener('pointerdown', (e) => {
      this.updatePointer(e);
      this.pointer.down = true;
      this.pressed.shoot = true; // Click shoots / kicks
    });

    canvas.addEventListener('pointermove', (e) => {
      this.updatePointer(e);
    });

    canvas.addEventListener('pointerup', () => {
      this.pointer.down = false;
    });

    canvas.addEventListener('pointercancel', () => {
      this.pointer.down = false;
    });
  }

  updatePointer(e) {
    if (!this.canvas) return;
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = this.canvas.width / rect.width;
    const scaleY = this.canvas.height / rect.height;
    this.pointer.x = (e.clientX - rect.left) * scaleX;
    this.pointer.y = (e.clientY - rect.top) * scaleY;
  }

  axes() {
    let x = 0;
    let y = 0;

    if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) x -= 1;
    if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) x += 1;
    if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) y -= 1;
    if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) y += 1;

    // Normalise diagonal movement
    if (x !== 0 && y !== 0) {
      x *= 0.7071;
      y *= 0.7071;
    }

    return { x, y };
  }

  take(action) {
    const val = !!this.pressed[action];
    this.pressed[action] = false;
    return val;
  }

  isSprinting() {
    return this.keys.has('ShiftLeft') || this.keys.has('ShiftRight');
  }
}
