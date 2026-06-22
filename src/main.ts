import { GameState } from './game/GameState.ts';
import { Renderer } from './game/Renderer.ts';
import { InputHandler } from './game/InputHandler.ts';
import { AudioEngine } from './game/AudioEngine.ts';
import { DEFAULT_CONFIG } from './types/game.ts';

function getCanvasSize(): { width: number; height: number } {
  const maxW = Math.min(window.innerWidth, 1100);
  const maxH = Math.min(window.innerHeight, 750);
  const aspect = DEFAULT_CONFIG.width / DEFAULT_CONFIG.height;

  let w = maxW;
  let h = w / aspect;
  if (h > maxH) {
    h = maxH;
    w = h * aspect;
  }
  return { width: Math.floor(w), height: Math.floor(h) };
}

function main(): void {
  const canvas = document.getElementById('game-canvas') as HTMLCanvasElement | null;
  const loading = document.getElementById('loading') as HTMLElement | null;

  if (!canvas) throw new Error('Canvas element not found');

  const { width, height } = getCanvasSize();
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;

  const audio = new AudioEngine();
  const state = new GameState(DEFAULT_CONFIG.width, DEFAULT_CONFIG.height, audio);
  const renderer = new Renderer(canvas, DEFAULT_CONFIG.width, DEFAULT_CONFIG.height);
  const input = new InputHandler();

  const scale = width / DEFAULT_CONFIG.width;
  canvas.style.transform = `translate(-50%, -50%) scale(${scale})`;

  if (loading) {
    loading.classList.add('hidden');
    setTimeout(() => loading.remove(), 600);
  }

  let lastTime: number | null = null;
  const MAX_DT = 1 / 20;

  function loop(timestamp: number): void {
    if (lastTime === null) lastTime = timestamp;
    const dtSec = Math.min((timestamp - lastTime) / 1000, MAX_DT);
    lastTime = timestamp;

    const inputState = input.getState();
    state.update(dtSec, inputState);
    renderer.render(state, dtSec);
    input.clearFrame();

    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);

  window.addEventListener('resize', () => {
    const { width: newW, height: newH } = getCanvasSize();
    canvas.style.width = `${newW}px`;
    canvas.style.height = `${newH}px`;
    const newScale = newW / DEFAULT_CONFIG.width;
    canvas.style.transform = `translate(-50%, -50%) scale(${newScale})`;
  });
}

main();
