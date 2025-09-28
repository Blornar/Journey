import { SceneManager } from './sceneManager';
import { clamp } from './utils';

export class Game {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private manager: SceneManager;
  private lastTime = 0;
  private accumulator = 0;
  private readonly timestep = 1000 / 60;

  constructor(canvas: HTMLCanvasElement, manager: SceneManager) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Canvas 2D context unavailable');
    }
    this.ctx = ctx;
    this.manager = manager;
    this.resize();
    window.addEventListener('resize', () => this.resize());
    requestAnimationFrame((t) => this.loop(t));
  }

  private resize() {
    this.canvas.width = 960;
    this.canvas.height = 540;
  }

  private loop(time: number) {
    const delta = time - this.lastTime;
    this.lastTime = time;
    const clamped = clamp(delta, 0, 100);
    this.accumulator += clamped;
    while (this.accumulator >= this.timestep) {
      this.manager.update(this.timestep / 1000);
      this.accumulator -= this.timestep;
    }
    this.ctx.imageSmoothingEnabled = false;
    this.ctx.fillStyle = '#040208';
    this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    this.manager.render(this.ctx);
    requestAnimationFrame((t) => this.loop(t));
  }
}
