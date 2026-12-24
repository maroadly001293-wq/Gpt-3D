const canvas = document.getElementById("game-canvas");
const loading = document.getElementById("loading");

async function boot() {
  try {
    const { Game } = await import("./core/Game.js");
    const game = new Game(canvas);
    loading.classList.add("hidden");
    game.run();
    window.GPT3D = game;
  } catch (error) {
    console.error("Gpt-3D boot failed:", error);
    loading.innerHTML = '<span>GPT—3D</span><small>THE FACILITY COULD NOT START. CHECK YOUR CONNECTION AND RELOAD.</small>';
  }
}

boot();
