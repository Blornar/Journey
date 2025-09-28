import { TileMap } from './tilemap';

export type EnemyType = 'bat' | 'beetle' | 'sentry';

export interface EnemyDef {
  type: EnemyType;
  x: number;
  y: number;
  patrol?: [number, number];
}

export class Enemy {
  x: number;
  y: number;
  width = 16;
  height = 16;
  vx = 30;
  vy = 0;
  type: EnemyType;
  patrol?: [number, number];

  constructor(def: EnemyDef) {
    this.type = def.type;
    this.x = def.x;
    this.y = def.y;
    this.patrol = def.patrol;
    if (this.patrol) {
      this.vx = Math.sign(this.patrol[1] - this.patrol[0]) * 30;
    }
  }

  update(dt: number, tilemap: TileMap) {
    if (this.type === 'bat') {
      this.y += Math.sin(performance.now() / 250 + this.x) * 10 * dt;
      this.x += this.vx * dt;
      this.wrapPatrol();
      return;
    }

    this.x += this.vx * dt;
    const left = Math.floor(this.x / tilemap.tileSize);
    const right = Math.floor((this.x + this.width) / tilemap.tileSize);
    const bottom = Math.floor((this.y + this.height) / tilemap.tileSize);

    if (this.vx > 0 && tilemap.isSolid(right, bottom)) {
      this.vx = -this.vx;
    } else if (this.vx < 0 && tilemap.isSolid(left, bottom)) {
      this.vx = -this.vx;
    }
    this.wrapPatrol();
  }

  private wrapPatrol() {
    if (!this.patrol) return;
    const [min, max] = this.patrol;
    if (this.x < min) {
      this.x = min;
      this.vx = Math.abs(this.vx);
    } else if (this.x > max) {
      this.x = max;
      this.vx = -Math.abs(this.vx);
    }
  }

  rect() {
    return { x: this.x, y: this.y, w: this.width, h: this.height };
  }
}
