import { InputSystem } from '../systems/input';
import { TileMap } from './tilemap';
import { clamp } from './utils';

export interface PlayerStats {
  gems: number;
  artifacts: number;
  deaths: number;
  time: number;
  lives: number;
}

export class Player {
  x = 0;
  y = 0;
  vx = 0;
  vy = 0;
  width = 16;
  height = 24;
  onGround = false;
  climbing = false;
  coyoteTimer = 0;
  jumpBuffer = 0;
  facing = 1;
  stats: PlayerStats = { gems: 0, artifacts: 0, deaths: 0, time: 0, lives: 3 };

  constructor(private input: InputSystem) {}

  spawn(x: number, y: number) {
    this.x = x;
    this.y = y;
    this.vx = 0;
    this.vy = 0;
    this.onGround = false;
    this.climbing = false;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
  }

  addTime(dt: number) {
    this.stats.time += dt;
  }

  update(dt: number, tilemap: TileMap) {
    const speed = 80;
    const gravity = 520;
    const jumpImpulse = -220;
    const maxFall = 320;

    const move = (this.input.isDown('right') ? 1 : 0) - (this.input.isDown('left') ? 1 : 0);
    if (move !== 0) {
      this.facing = move;
    }

    const onLadder = this.checkLadder(tilemap);
    const climbIntent = this.input.isDown('up') || this.input.isDown('down');
    if (!onLadder) {
      this.climbing = false;
    } else if (this.climbing || climbIntent) {
      this.climbing = true;
    }

    if (this.climbing) {
      const vertical = (this.input.isDown('down') ? 1 : 0) - (this.input.isDown('up') ? 1 : 0);
      this.vy = vertical * speed;
      this.vx = move * speed * 0.5;
      this.onGround = false;
      this.coyoteTimer = 0.08;
    } else {
      this.vx = move * speed;
      this.vy += gravity * dt;
      this.vy = clamp(this.vy, -Math.abs(jumpImpulse), maxFall);
    }

    if (this.input.wasPressed('jump')) {
      this.jumpBuffer = 0.1;
    }

    if (this.jumpBuffer > 0) {
      this.jumpBuffer -= dt;
    }

    if (this.onGround) {
      this.coyoteTimer = 0.08;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if ((this.coyoteTimer > 0 || this.climbing || onLadder) && this.jumpBuffer > 0) {
      this.jump(tilemap, jumpImpulse);
    }

    this.integrate(dt, tilemap);
  }

  private jump(tilemap: TileMap, jumpImpulse: number) {
    this.jumpBuffer = 0;
    this.coyoteTimer = 0;
    this.onGround = false;
    this.climbing = false;
    this.vy = jumpImpulse;
    const tilePos = tilemap.worldToTile(this.x + this.width / 2, this.y + this.height + 1);
    tilemap.triggerCrumble(tilePos.x, tilePos.y);
  }

  private checkLadder(tilemap: TileMap) {
    const centerX = this.x + this.width / 2;
    const headY = this.y + this.height / 2;
    const tilePos = tilemap.worldToTile(centerX, headY);
    return tilemap.isLadder(tilePos.x, tilePos.y);
  }

  private integrate(dt: number, tilemap: TileMap) {
    this.x += this.vx * dt;
    this.resolveHorizontal(tilemap);
    this.y += this.vy * dt;
    this.resolveVertical(tilemap);
  }

  private resolveHorizontal(tilemap: TileMap) {
    const left = Math.floor((this.x + 2) / tilemap.tileSize);
    const right = Math.floor((this.x + this.width - 2) / tilemap.tileSize);
    const top = Math.floor((this.y + 4) / tilemap.tileSize);
    const bottom = Math.floor((this.y + this.height - 4) / tilemap.tileSize);

    if (this.vx > 0) {
      for (let ty = top; ty <= bottom; ty++) {
        if (tilemap.isSolid(right, ty)) {
          this.x = right * tilemap.tileSize - this.width;
          this.vx = 0;
          return;
        }
      }
    } else if (this.vx < 0) {
      for (let ty = top; ty <= bottom; ty++) {
        if (tilemap.isSolid(left, ty)) {
          this.x = (left + 1) * tilemap.tileSize;
          this.vx = 0;
          return;
        }
      }
    }
  }

  private resolveVertical(tilemap: TileMap) {
    const left = Math.floor((this.x + 2) / tilemap.tileSize);
    const right = Math.floor((this.x + this.width - 2) / tilemap.tileSize);
    const bottom = Math.floor((this.y + this.height - 1) / tilemap.tileSize);
    const top = Math.floor((this.y + 4) / tilemap.tileSize);

    if (this.vy > 0) {
      for (let tx = left; tx <= right; tx++) {
        if (tilemap.isSolid(tx, bottom)) {
          this.y = bottom * tilemap.tileSize - this.height;
          this.vy = 0;
          this.onGround = true;
          return;
        }
      }
      this.onGround = false;
    } else if (this.vy < 0) {
      for (let tx = left; tx <= right; tx++) {
        if (tilemap.isSolid(tx, top)) {
          this.y = (top + 1) * tilemap.tileSize;
          this.vy = 0;
          return;
        }
      }
    } else {
      this.onGround = false;
    }
  }

  bounds() {
    return { x: this.x, y: this.y, w: this.width, h: this.height };
  }

  collidesRect(rect: { x: number; y: number; w: number; h: number }) {
    const a = this.bounds();
    return (
      a.x < rect.x + rect.w &&
      a.x + a.w > rect.x &&
      a.y < rect.y + rect.h &&
      a.y + a.h > rect.y
    );
  }
}
