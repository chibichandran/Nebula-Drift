export class InputHandler {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, active: false };

    window.addEventListener('keydown', (e) => {
      this.keys.add(e.code);
      if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) {
        e.preventDefault();
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.code);
    });

    canvas.addEventListener('mousemove', (e) => {
      const rect = canvas.getBoundingClientRect();
      this.mouse.x = e.clientX - rect.left;
      this.mouse.y = e.clientY - rect.top;
      this.mouse.active = true;
    });

    canvas.addEventListener('mousedown', () => {
      this.mouse.down = true;
    });

    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
  }

  isDown(code) {
    return this.keys.has(code);
  }

  get thrust() {
    return this.isDown('KeyW') || this.isDown('ArrowUp');
  }

  get brake() {
    return this.isDown('KeyS') || this.isDown('ArrowDown');
  }

  get turnLeft() {
    return this.isDown('KeyA') || this.isDown('ArrowLeft');
  }

  get turnRight() {
    return this.isDown('KeyD') || this.isDown('ArrowRight');
  }

  get boost() {
    return this.isDown('ShiftLeft') || this.isDown('ShiftRight');
  }

  get fire() {
    return this.isDown('Space') || this.mouse.down;
  }
}
