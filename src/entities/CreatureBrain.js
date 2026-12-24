export class CreatureBrain {
  constructor() {
    this.state = "idle";
    this.lastKnownPosition = null;
    this.memoryRemaining = 0;
    this.observeRemaining = 0;
  }

  update(dt, senses) {
    const { visible, heard, playerPosition, distance, sprinting } = senses;

    if (visible) {
      this.lastKnownPosition = { x: playerPosition.x, z: playerPosition.z };
      this.memoryRemaining = 7;

      if (distance <= 7 || sprinting && distance <= 12) {
        this.state = "pursue";
        this.observeRemaining = 0;
        return this.intent(this.lastKnownPosition, 1.55, "run");
      }

      if (this.state !== "stalk" && this.state !== "observe") {
        this.state = "observe";
        this.observeRemaining = 1.25;
      }

      if (this.state === "observe") {
        this.observeRemaining = Math.max(0, this.observeRemaining - dt);
        if (this.observeRemaining > 0) return this.intent(this.lastKnownPosition, 0, "idle");
        this.state = "stalk";
      }

      return this.intent(this.lastKnownPosition, 0.82, "walk");
    }

    if (heard) {
      this.lastKnownPosition = { x: playerPosition.x, z: playerPosition.z };
      this.memoryRemaining = 5;
      this.state = "investigate";
      return this.intent(this.lastKnownPosition, sprinting ? 1.3 : 0.95, "walk");
    }

    if (this.memoryRemaining > 0 && this.lastKnownPosition) {
      this.memoryRemaining = Math.max(0, this.memoryRemaining - dt);
      if (this.memoryRemaining > 0) {
        this.state = "search";
        return this.intent(this.lastKnownPosition, 0.68, "walk");
      }
    }

    this.state = "idle";
    return this.intent(null, 0, "idle");
  }

  intent(target, speed, animation) {
    return {
      state: this.state,
      target: target ? { x: target.x, z: target.z } : null,
      speed,
      animation
    };
  }
}
