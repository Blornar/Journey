import { SpriteAtlas } from '../assets/spriteAtlas';

const CHAR_MAP = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!? :.-';

export function drawText(
  ctx: CanvasRenderingContext2D,
  atlas: SpriteAtlas,
  text: string,
  x: number,
  y: number,
  scale = 2,
) {
  let dx = x;
  for (const ch of text.toUpperCase()) {
    const index = CHAR_MAP.indexOf(ch);
    if (index === -1) {
      dx += 8 * scale;
      continue;
    }
    const frame = atlas.get(`font_${index}`);
    if (!frame) {
      dx += 8 * scale;
      continue;
    }
    ctx.drawImage(
      frame.image,
      frame.x,
      frame.y,
      frame.width,
      frame.height,
      dx,
      y,
      frame.width * scale,
      frame.height * scale,
    );
    dx += frame.width * scale;
  }
}
