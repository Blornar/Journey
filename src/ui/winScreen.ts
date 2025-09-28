import { SpriteAtlas } from '../assets/spriteAtlas';
import { drawText } from './pixelFont';
import { PlayerStats } from '../game/player';

export class WinScreen {
  active = false;
  stats: PlayerStats | null = null;

  show(stats: PlayerStats) {
    this.active = true;
    this.stats = { ...stats };
  }

  hide() {
    this.active = false;
  }

  draw(ctx: CanvasRenderingContext2D, atlas: SpriteAtlas) {
    if (!this.active || !this.stats) return;
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.8)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    drawText(ctx, atlas, 'JOURNEY TO THE CENTRE OF THE EARTH', 60, 120, 2);
    drawText(ctx, atlas, 'DEPTH REACHED!', 180, 160, 2);
    drawText(ctx, atlas, `TIME ${(this.stats.time).toFixed(1)}S`, 200, 210, 2);
    drawText(ctx, atlas, `DEATHS ${this.stats.deaths}`, 200, 240, 2);
    drawText(ctx, atlas, `GEMS ${this.stats.gems}`, 200, 270, 2);
    drawText(ctx, atlas, `ARTIFACTS ${this.stats.artifacts}`, 200, 300, 2);
    drawText(ctx, atlas, 'PRESS R TO RESTART', 160, 360, 2);
  }
}
