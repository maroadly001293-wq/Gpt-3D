import { Game } from "./core/Game.js";

const canvas = document.getElementById("game-canvas");
const loading = document.getElementById("loading");

try {
  const game = new Game(canvas);
  loading.classList.add("hidden");
  game.run();
  window.GPT3D = game;
} catch (error) {
  console.error("Gpt-3D boot failed:", error);
  loading.innerHTML = '<span>GPT—3D</span><small>THE FACILITY COULD NOT START. RELOAD TO TRY AGAIN.</small>';
}
