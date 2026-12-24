export class AudioSystem {
  constructor() {
    this.context = null;
    this.master = null;
    this.enabled = true;
  }

  unlock() {
    if (this.context) {
      if (this.context.state === "suspended") this.context.resume();
      return;
    }
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    this.context = new Context();
    this.master = this.context.createGain();
    this.master.gain.value = 0.2;
    this.master.connect(this.context.destination);
    const drone = this.context.createOscillator();
    const gain = this.context.createGain();
    drone.type = "sawtooth";
    drone.frequency.value = 42;
    gain.gain.value = 0.018;
    drone.connect(gain);
    gain.connect(this.master);
    drone.start();
  }

  tone(frequency = 220, duration = 0.1, type = "sine", volume = 0.08) {
    if (!this.context || !this.enabled) return;
    const oscillator = this.context.createOscillator();
    const gain = this.context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, this.context.currentTime);
    gain.gain.setValueAtTime(volume, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, this.context.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(this.master);
    oscillator.start();
    oscillator.stop(this.context.currentTime + duration);
  }

  setMuted(muted) {
    this.enabled = !muted;
    if (this.master) this.master.gain.setTargetAtTime(muted ? 0 : 0.2, this.context.currentTime, 0.08);
  }
}
