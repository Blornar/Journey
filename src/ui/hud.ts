import { SpriteAtlas } from '../assets/spriteAtlas';
import { Player } from '../game/player';
import { drawText } from './pixelFont';

export class HUD {
  draw(ctx: CanvasRenderingContext2D, atlas: SpriteAtlas, player: Player, levelIndex: number) {
    const hearts = Math.max(0, player.stats.lives);
    for (let i = 0; i < hearts; i++) {
      atlas.draw(ctx, 'ui_0', 16 + i * 20, 16, 16, 16);
    }
    drawText(ctx, atlas, `GEMS ${player.stats.gems.toString().padStart(3, '0')}`, 16, 48, 2);
    drawText(ctx, atlas, `DEPTH ${levelIndex + 1}/50`, 16, 80, 2);
  }
}
