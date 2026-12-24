export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.moveTouch = { x: 0, y: 0 };
    this.sprintTouch = false;
    this.lookDelta = { x: 0, y: 0 };
    window.addEventListener("keydown", event => this.keys.add(event.code));
    window.addEventListener("keyup", event => this.keys.delete(event.code));
    document.addEventListener("mousemove", event => {
      if (document.pointerLockElement !== this.canvas) return;
      this.lookDelta.x += event.movementX;
      this.lookDelta.y += event.movementY;
    });
    window.addEventListener("blur", () => this.reset());
  }

  setMoveTouch(x, y) {
    this.moveTouch.x = x;
    this.moveTouch.y = y;
  }

  setSprintTouch(active) {
    this.sprintTouch = !!active;
  }

  addTouchLook(dx, dy) {
    this.lookDelta.x += dx;
    this.lookDelta.y += dy;
  }

  consumeLook() {
    const delta = { x: this.lookDelta.x, y: this.lookDelta.y };
    this.lookDelta.x = 0;
    this.lookDelta.y = 0;
    return delta;
  }

  reset() {
    this.keys.clear();
    this.moveTouch.x = this.moveTouch.y = 0;
    this.sprintTouch = false;
    this.lookDelta.x = this.lookDelta.y = 0;
  }
}
