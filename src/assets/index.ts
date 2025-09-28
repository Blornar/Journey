import { SpriteAtlas, SpriteSheetDef } from './spriteAtlas';

export const SHEETS: SpriteSheetDef[] = [
  { key: 'tiles', url: '/assets/tiles.png', tileWidth: 16, tileHeight: 16 },
  { key: 'player', url: '/assets/player.png', tileWidth: 24, tileHeight: 24, columns: 8, rows: 2 },
  { key: 'enemies', url: '/assets/enemies.png', tileWidth: 24, tileHeight: 24, columns: 8, rows: 2 },
  { key: 'props', url: '/assets/props.png', tileWidth: 16, tileHeight: 16 },
  { key: 'ui', url: '/assets/ui.png', tileWidth: 16, tileHeight: 16, columns: 8, rows: 2 },
  { key: 'font', url: '/assets/font.png', tileWidth: 8, tileHeight: 8, columns: 16, rows: 6 },
];

export async function loadAtlas(useFallback = false): Promise<SpriteAtlas> {
  const atlas = new SpriteAtlas(SHEETS, useFallback);
  try {
    await atlas.load();
    return atlas;
  } catch (err) {
    if (useFallback) {
      throw err;
    }
    console.warn('Falling back to placeholder rendering because assets are missing.', err);
    return loadAtlas(true);
  }
}
