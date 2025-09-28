import { SpriteAtlas } from '../assets/spriteAtlas';
import { drawText } from './pixelFont';

export class TitleCard {
  private timer = 0;
  private showing = false;
  private levelName = '';
  private depth = 0;

  show(name: string, depth: number) {
    this.levelName = name;
    this.depth = depth;
    this.timer = 1.9;
    this.showing = true;
  }

  update(dt: number) {
    if (!this.showing) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      this.showing = false;
    }
  }

  isActive() {
    return this.showing;
  }

  draw(ctx: CanvasRenderingContext2D, atlas: SpriteAtlas) {
    if (!this.showing) return;
    const total = 1.9;
    const fade = 0.25;
    const t = this.timer;
    let alpha = 1;
    if (t > total - fade) {
      alpha = (total - t) / fade;
    } else if (t < fade) {
      alpha = t / fade;
    }
    alpha = Math.max(0, Math.min(1, alpha));
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = 'rgba(0,0,0,0.7)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    const width = ctx.canvas.width;
    drawText(ctx, atlas, `LEVEL ${this.depth + 1}/50`, width / 2 - 120, ctx.canvas.height / 2 - 40, 3);
    drawText(ctx, atlas, this.levelName, width / 2 - this.levelName.length * 12, ctx.canvas.height / 2, 3);
  }
}
