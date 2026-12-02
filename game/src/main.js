// Star Salvage — boot, game loop and screenshot staging. One job: wire the
// canvas, input, world and renderer together and run the frames.
const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

Input.init(canvas);
World.reset();

const params = new URLSearchParams(window.location.search);
const shotKind = params.get('shot');
const shotWave = parseInt(params.get('wave') || '3', 10);
const shotScore = parseInt(params.get('score') || '1250', 10);

let lastTime = performance.now();

function frame(now) {
  const dt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;
  if (Input.consume('Enter') && World.screen === 'title') World.startGame();
  if (Input.consume(' ') && World.screen === 'title') World.startGame();
  if (Input.consume('Mouse') && World.screen === 'title') World.startGame();
  if (Input.consume('p') || Input.consume('P')) {
    if (World.screen === 'play') World.screen = 'paused';
    else if (World.screen === 'paused') World.screen = 'play';
  }
  if ((Input.consume('r') || Input.consume('R')) && (World.screen === 'over' || World.screen === 'paused')) World.startGame();
  if (Input.consume('Enter') && World.screen === 'over') World.startGame();
  World.update(dt);
  Render.draw(ctx);
  Input.endFrame();
  requestAnimationFrame(frame);
}

if (shotKind) {
  // Staged still for screenshots: deterministic scene, one frame, no loop.
  AudioFX.enabled = false;
  World.setupShot(shotKind, shotWave, shotScore);
  World.time = 1.2;
  Render.draw(ctx);
} else {
  requestAnimationFrame(frame);
}
