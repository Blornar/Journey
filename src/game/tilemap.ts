import { LevelDef, TileCode } from './types';

const CHAR_TABLE: Record<string, TileCode> = {
  '#': 'solid',
  '.': 'empty',
  ' ': 'empty',
  'L': 'ladder',
  'S': 'spike',
  '^': 'spike',
  'V': 'spike',
  '~': 'lava',
  'D': 'door',
  'C': 'crumble',
  'M': 'moving',
  'B': 'breakable',
  'E': 'exit',
};

export class TileMap {
  readonly width: number;
  readonly height: number;
  readonly tileSize: number;
  private tiles: TileCode[];
  private crumbleTimers = new Map<number, number>();
  private breakTimers = new Map<number, number>();

  constructor(private def: LevelDef) {
    this.width = def.width;
    this.height = def.height;
    this.tileSize = def.tileSize;
    this.tiles = new Array(this.width * this.height).fill('empty');
    for (let y = 0; y < def.height; y++) {
      const row = def.tiles[y] ?? '';
      for (let x = 0; x < def.width; x++) {
        const ch = row[x] ?? ' ';
        this.tiles[x + y * this.width] = CHAR_TABLE[ch] ?? 'empty';
      }
    }
  }

  index(x: number, y: number) {
    return x + y * this.width;
  }

  tileAt(x: number, y: number): TileCode {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return 'solid';
    return this.tiles[this.index(x, y)];
  }

  setTile(x: number, y: number, code: TileCode) {
    if (x < 0 || y < 0 || x >= this.width || y >= this.height) return;
    this.tiles[this.index(x, y)] = code;
  }

  worldToTile(px: number, py: number) {
    return {
      x: Math.floor(px / this.tileSize),
      y: Math.floor(py / this.tileSize),
    };
  }

  tileToWorld(x: number, y: number) {
    return {
      x: x * this.tileSize,
      y: y * this.tileSize,
    };
  }

  update(dt: number) {
    const toDelete: number[] = [];
    for (const [idx, timer] of this.crumbleTimers.entries()) {
      const next = timer - dt;
      if (next <= 0) {
        this.tiles[idx] = 'empty';
        toDelete.push(idx);
      } else {
        this.crumbleTimers.set(idx, next);
      }
    }
    toDelete.forEach((idx) => this.crumbleTimers.delete(idx));
    toDelete.length = 0;
    for (const [idx, timer] of this.breakTimers.entries()) {
      const next = timer - dt;
      if (next <= 0) {
        this.tiles[idx] = 'empty';
        toDelete.push(idx);
      } else {
        this.breakTimers.set(idx, next);
      }
    }
    toDelete.forEach((idx) => this.breakTimers.delete(idx));
  }

  triggerCrumble(x: number, y: number) {
    const idx = this.index(x, y);
    if (this.tiles[idx] === 'crumble' && !this.crumbleTimers.has(idx)) {
      this.crumbleTimers.set(idx, 0.8);
    }
  }

  triggerBreak(x: number, y: number) {
    const idx = this.index(x, y);
    if (this.tiles[idx] === 'breakable' && !this.breakTimers.has(idx)) {
      this.breakTimers.set(idx, 0.4);
    }
  }

  isLadder(x: number, y: number) {
    return this.tileAt(x, y) === 'ladder';
  }

  isSolid(x: number, y: number) {
    const tile = this.tileAt(x, y);
    return tile === 'solid' || tile === 'door' || tile === 'moving' || tile === 'breakable' || tile === 'spike';
  }

  isHazard(x: number, y: number) {
    const tile = this.tileAt(x, y);
    return tile === 'spike' || tile === 'lava';
  }

  isBreakable(x: number, y: number) {
    return this.tileAt(x, y) === 'breakable';
  }
}
