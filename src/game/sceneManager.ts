export interface SceneContext {
  change(scene: Scene): void;
  push?(scene: Scene): void;
}

export interface Scene {
  update(dt: number, ctx: SceneContext): void;
  render(ctx: CanvasRenderingContext2D): void;
  onEnter?(): void;
  onExit?(): void;
}

export class SceneManager implements SceneContext {
  private current: Scene;

  constructor(initial: Scene) {
    this.current = initial;
    this.current.onEnter?.();
  }

  update(dt: number) {
    this.current.update(dt, this);
  }

  render(ctx: CanvasRenderingContext2D) {
    this.current.render(ctx);
  }

  change(scene: Scene) {
    this.current.onExit?.();
    this.current = scene;
    this.current.onEnter?.();
  }
}
