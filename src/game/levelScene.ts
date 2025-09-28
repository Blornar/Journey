import { SpriteAtlas } from '../assets/spriteAtlas';
import { loadBackgrounds } from '../assets/backgrounds';
import { AudioSystem } from '../systems/audio';
import { InputSystem } from '../systems/input';
import { HUD } from '../ui/hud';
import { TitleCard } from '../ui/titleCard';
import { WinScreen } from '../ui/winScreen';
import { drawText } from '../ui/pixelFont';
import { Enemy } from './enemies';
import { Player } from './player';
import { Scene, SceneContext } from './sceneManager';
import { TileMap } from './tilemap';
import { LevelDef } from './types';
import { clamp } from './utils';

interface LevelObject {
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  target?: string;
  axis?: 'horizontal' | 'vertical';
  range?: number;
  speed?: number;
  open?: boolean;
  timer?: number;
  prevTile?: { x: number; y: number };
  currentX?: number;
  currentY?: number;
  permanent?: boolean;
}

interface CollectibleState {
  type: string;
  x: number;
  y: number;
  w: number;
  h: number;
  taken: boolean;
}

export class LevelScene implements Scene {
  private level: LevelDef;
  private tilemap: TileMap;
  private enemies: Enemy[] = [];
  private objects: LevelObject[] = [];
  private collectibles: CollectibleState[] = [];
  private exits: Array<{ x: number; y: number; w: number; h: number }> = [];
  private hud = new HUD();
  private titleCard = new TitleCard();
  private winScreen = new WinScreen();
  private camera = { x: 0, y: 0 };
  private keys = 0;
  private paused = false;
  private backgrounds: HTMLImageElement[] = [];

  constructor(
    private atlas: SpriteAtlas,
    private input: InputSystem,
    private audio: AudioSystem,
    private player: Player,
    private getLevel: (idx: number) => LevelDef,
    private index: number,
  ) {
    this.level = this.getLevel(index);
    this.tilemap = new TileMap(this.level);
    this.setupLevel();
    loadBackgrounds()
      .then((images) => (this.backgrounds = images))
      .catch(() => {
        this.backgrounds = [];
      });
    this.titleCard.show(this.level.name, index);
  }

  onEnter() {}
  onExit() {}

  update(dt: number, _context: SceneContext) {
    this.input.update();

    if (this.winScreen.active) {
      if (this.input.wasPressed('restart')) {
        this.winScreen.hide();
        this.player.stats = { gems: 0, artifacts: 0, deaths: 0, time: 0, lives: 3 };
        this.loadLevel(0);
      }
      return;
    }

    this.player.addTime(dt);

    this.titleCard.update(dt);
    if (this.titleCard.isActive()) {
      return;
    }

    if (this.input.wasPressed('pause')) {
      this.paused = !this.paused;
    }

    if (this.paused) {
      return;
    }

    if (this.input.wasPressed('restart')) {
      this.respawn();
      return;
    }

    this.tilemap.update(dt);
    this.updateMovingPlatforms(dt);
    this.player.update(dt, this.tilemap);

    this.handleHazards();
    this.handleCollectibles(dt);
    this.handleDoors();
    this.updateEnemies(dt);
    this.checkEnemyHits();
    this.checkExit();
    this.updateCamera();
  }

  render(ctx: CanvasRenderingContext2D) {
    this.drawBackground(ctx);
    ctx.save();
    ctx.translate(-this.camera.x, -this.camera.y);
    this.drawTiles(ctx);
    this.drawCollectibles(ctx);
    this.drawObjects(ctx);
    this.drawEnemies(ctx);
    this.drawPlayer(ctx);
    ctx.restore();
    this.hud.draw(ctx, this.atlas, this.player, this.index);
    if (this.paused) {
      this.drawPauseOverlay(ctx);
    }
    this.titleCard.draw(ctx, this.atlas);
    this.winScreen.draw(ctx, this.atlas);
  }

  private setupLevel() {
    this.keys = 0;
    this.objects = this.level.objects.map((obj) => ({
      type: obj.type,
      x: obj.x * this.level.tileSize,
      y: obj.y * this.level.tileSize,
      w: this.level.tileSize,
      h: this.level.tileSize,
      target: obj.target,
      axis: obj.axis,
      range: obj.range,
      speed: obj.speed ?? 35,
      open: obj.type === 'door' ? false : undefined,
      timer: obj.type === 'pressurePlate' ? 0 : undefined,
      currentX: obj.x * this.level.tileSize,
      currentY: obj.y * this.level.tileSize,
    }));
    for (const obj of this.objects) {
      if (obj.type === 'movingPlatform') {
        const tileX = Math.round(obj.x / this.level.tileSize);
        const tileY = Math.round(obj.y / this.level.tileSize);
        obj.prevTile = { x: tileX, y: tileY };
        this.tilemap.setTile(tileX, tileY, 'moving');
      }
    }
    this.enemies = this.level.enemies.map((e) =>
      new Enemy({
        type: e.type as any,
        x: e.x * this.level.tileSize,
        y: e.y * this.level.tileSize,
        patrol: e.patrol
          ? [e.patrol[0] * this.level.tileSize, e.patrol[1] * this.level.tileSize]
          : undefined,
      }),
    );
    this.collectibles = this.level.collectibles.map((c) => ({
      type: c.type,
      x: c.x * this.level.tileSize,
      y: c.y * this.level.tileSize,
      w: this.level.tileSize,
      h: this.level.tileSize,
      taken: false,
    }));
    this.exits = this.level.exits.map((e) => ({
      x: e.x * this.level.tileSize,
      y: e.y * this.level.tileSize,
      w: this.level.tileSize,
      h: this.level.tileSize,
    }));
    this.player.spawn(this.level.playerStart.x * this.level.tileSize, this.level.playerStart.y * this.level.tileSize);
  }

  private updateMovingPlatforms(dt: number) {
    for (const obj of this.objects) {
      if (obj.type !== 'movingPlatform') continue;
      if (!obj.range) continue;
      if (!obj.axis) obj.axis = 'horizontal';
      const speed = obj.speed ?? 40;
      obj.timer = (obj.timer ?? 0) + dt * speed;
      const offset = Math.sin(obj.timer / obj.range) * obj.range;
      if (obj.prevTile) {
        this.tilemap.setTile(obj.prevTile.x, obj.prevTile.y, 'empty');
      }
      const worldX = obj.x + (obj.axis === 'horizontal' ? offset : 0);
      const worldY = obj.y + (obj.axis === 'vertical' ? offset : 0);
      const tileX = Math.round(worldX / this.level.tileSize);
      const tileY = Math.round(worldY / this.level.tileSize);
      obj.prevTile = { x: tileX, y: tileY };
      obj.currentX = worldX;
      obj.currentY = worldY;
      this.tilemap.setTile(tileX, tileY, 'moving');
    }
  }

  private handleHazards() {
    const bounds = this.player.bounds();
    const tiles = [
      this.tilemap.worldToTile(bounds.x + bounds.w / 2, bounds.y + bounds.h - 2),
      this.tilemap.worldToTile(bounds.x + 4, bounds.y + bounds.h - 2),
      this.tilemap.worldToTile(bounds.x + bounds.w - 4, bounds.y + bounds.h - 2),
    ];
    for (const t of tiles) {
      if (this.tilemap.tileAt(t.x, t.y) === 'crumble') {
        this.tilemap.triggerCrumble(t.x, t.y);
      } else if (this.tilemap.isBreakable(t.x, t.y)) {
        this.tilemap.triggerBreak(t.x, t.y);
      }
    }
    if (tiles.some((t) => this.tilemap.isHazard(t.x, t.y))) {
      this.killPlayer();
      return;
    }
  }

  private handleCollectibles(dt: number) {
    for (const item of this.collectibles) {
      if (item.taken) continue;
      if (this.player.collidesRect(item)) {
        item.taken = true;
        if (item.type === 'gem') {
          this.player.stats.gems += 1;
          this.audio.play('collect');
        } else if (item.type === 'artifact') {
          this.player.stats.artifacts += 1;
          this.audio.play('collect');
        }
      }
    }

    for (const obj of this.objects) {
      if (obj.type === 'key' && !obj.open && this.player.collidesRect(obj)) {
        obj.open = true;
        this.keys += 1;
        this.audio.play('collect');
      }
      if (obj.type === 'pressurePlate') {
        if (this.player.collidesRect(obj)) {
          obj.timer = 1.5;
          for (const target of this.objects) {
            if (target.type === 'door' && target.target === obj.target) {
              this.openDoor(target, false);
            }
          }
        } else if ((obj.timer ?? 0) > 0) {
          obj.timer = Math.max(0, (obj.timer ?? 0) - dt);
          if (obj.timer === 0) {
            for (const target of this.objects) {
              if (target.type === 'door' && target.target === obj.target && !target.permanent) {
                this.closeDoor(target);
              }
            }
          }
        }
      }
    }
  }

  private handleDoors() {
    for (const obj of this.objects) {
      if (obj.type !== 'door' || obj.open) continue;
      if (this.player.collidesRect(obj) && this.keys > 0) {
        this.keys -= 1;
        this.openDoor(obj, true);
        this.audio.play('door');
      }
    }
  }

  private openDoor(obj: LevelObject, permanent: boolean) {
    obj.open = true;
    obj.permanent = permanent;
    const tileX = Math.round(obj.x / this.level.tileSize);
    const tileY = Math.round(obj.y / this.level.tileSize);
    this.tilemap.setTile(tileX, tileY, 'empty');
  }

  private closeDoor(obj: LevelObject) {
    if (obj.permanent) return;
    obj.open = false;
    const tileX = Math.round(obj.x / this.level.tileSize);
    const tileY = Math.round(obj.y / this.level.tileSize);
    this.tilemap.setTile(tileX, tileY, 'door');
  }

  private updateEnemies(dt: number) {
    for (const enemy of this.enemies) {
      enemy.update(dt, this.tilemap);
    }
  }

  private checkEnemyHits() {
    for (const enemy of this.enemies) {
      if (this.player.collidesRect(enemy.rect())) {
        this.killPlayer();
        return;
      }
    }
  }

  private checkExit() {
    const centerX = this.player.x + this.player.width / 2;
    const centerY = this.player.y + this.player.height / 2;
    for (const exit of this.exits) {
      if (
        centerX > exit.x &&
        centerX < exit.x + exit.w &&
        centerY > exit.y &&
        centerY < exit.y + exit.h
      ) {
        this.advance();
        break;
      }
    }
  }

  private advance() {
    if (this.index >= 49) {
      this.winScreen.show(this.player.stats);
      this.audio.play('win');
      return;
    }
    this.loadLevel(this.index + 1);
  }

  private respawn() {
    this.player.stats.deaths += 1;
    this.player.spawn(this.level.playerStart.x * this.level.tileSize, this.level.playerStart.y * this.level.tileSize);
  }

  private killPlayer() {
    this.audio.play('hurt');
    this.player.stats.lives -= 1;
    if (this.player.stats.lives < 0) {
      this.player.stats.lives = 3;
      this.player.stats.deaths += 1;
      this.player.stats.gems = Math.max(0, this.player.stats.gems - 5);
    }
    this.respawn();
  }

  private loadLevel(idx: number) {
    this.index = idx;
    this.level = this.getLevel(idx);
    this.tilemap = new TileMap(this.level);
    this.setupLevel();
    this.titleCard.show(this.level.name, this.index);
    if (this.index === 49) {
      this.winScreen.hide();
    }
  }

  private updateCamera() {
    const canvas = { width: 960, height: 540 };
    const worldWidth = this.level.width * this.level.tileSize;
    const worldHeight = this.level.height * this.level.tileSize;
    this.camera.x = clamp(this.player.x - canvas.width / 2 + this.player.width / 2, 0, Math.max(0, worldWidth - canvas.width));
    this.camera.y = clamp(
      this.player.y - canvas.height / 2 + this.player.height / 2,
      0,
      Math.max(0, worldHeight - canvas.height),
    );
  }

  private drawBackground(ctx: CanvasRenderingContext2D) {
    if (this.backgrounds.length === 0) {
      ctx.fillStyle = '#0a0f1f';
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      return;
    }
    const parallax = [0.2, 0.4, 0.6];
    for (let i = 0; i < this.backgrounds.length; i++) {
      const img = this.backgrounds[i];
      const offsetX = -this.camera.x * parallax[i];
      const offsetY = -this.camera.y * parallax[i];
      for (let x = offsetX % img.width - img.width; x < ctx.canvas.width; x += img.width) {
        for (let y = offsetY % img.height - img.height; y < ctx.canvas.height; y += img.height) {
          ctx.drawImage(img, x, y);
        }
      }
    }
  }

  private drawTiles(ctx: CanvasRenderingContext2D) {
    for (let y = 0; y < this.level.height; y++) {
      for (let x = 0; x < this.level.width; x++) {
        const tile = this.tilemap.tileAt(x, y);
        const screenX = x * this.level.tileSize;
        const screenY = y * this.level.tileSize;
        switch (tile) {
          case 'solid':
            this.atlas.draw(ctx, 'tiles_0', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          case 'ladder':
            this.atlas.draw(ctx, 'tiles_5', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          case 'spike':
            this.atlas.draw(ctx, 'tiles_10', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          case 'lava':
            this.atlas.draw(ctx, 'tiles_15', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          case 'door':
            this.atlas.draw(ctx, 'tiles_20', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          case 'crumble':
            this.atlas.draw(ctx, 'tiles_25', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          case 'moving':
            this.atlas.draw(ctx, 'tiles_30', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          case 'breakable':
            this.atlas.draw(ctx, 'tiles_35', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          case 'exit':
            this.atlas.draw(ctx, 'tiles_40', screenX, screenY, this.level.tileSize, this.level.tileSize);
            break;
          default:
            break;
        }
      }
    }
  }

  private drawCollectibles(ctx: CanvasRenderingContext2D) {
    for (const item of this.collectibles) {
      if (item.taken) continue;
      if (item.type === 'gem') {
        this.atlas.draw(ctx, 'props_0', item.x, item.y, item.w, item.h);
      } else if (item.type === 'artifact') {
        this.atlas.draw(ctx, 'props_1', item.x, item.y, item.w, item.h);
      }
    }
  }

  private drawObjects(ctx: CanvasRenderingContext2D) {
    for (const obj of this.objects) {
      if (obj.type === 'door' && obj.open) continue;
      if (obj.type === 'door') {
        this.atlas.draw(ctx, 'tiles_20', obj.x, obj.y, obj.w, obj.h);
      } else if (obj.type === 'key' && !obj.open) {
        this.atlas.draw(ctx, 'tiles_45', obj.x, obj.y, obj.w, obj.h);
      } else if (obj.type === 'movingPlatform') {
        const renderX = obj.currentX ?? obj.x;
        const renderY = obj.currentY ?? obj.y;
        this.atlas.draw(ctx, 'tiles_30', renderX, renderY, obj.w, obj.h);
      } else if (obj.type === 'pressurePlate') {
        this.atlas.draw(ctx, 'props_4', obj.x, obj.y, obj.w, obj.h);
      }
    }
  }

  private drawEnemies(ctx: CanvasRenderingContext2D) {
    let index = 0;
    for (const enemy of this.enemies) {
      const frame = enemy.type === 'bat' ? 0 : enemy.type === 'beetle' ? 4 : 8;
      this.atlas.draw(ctx, `enemies_${frame + (index % 4)}`, enemy.x, enemy.y, enemy.width, enemy.height);
      index++;
    }
  }

  private drawPlayer(ctx: CanvasRenderingContext2D) {
    const frame = this.player.onGround ? (Math.abs(this.player.vx) > 1 ? 2 : 0) : 6;
    this.atlas.draw(ctx, `player_${frame}`, this.player.x, this.player.y, this.player.width, this.player.height);
  }

  private drawPauseOverlay(ctx: CanvasRenderingContext2D) {
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.6)';
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    ctx.save();
    ctx.translate(ctx.canvas.width / 2 - 120, ctx.canvas.height / 2 - 20);
    ctx.fillStyle = '#221';
    ctx.fillRect(-20, -20, 240, 80);
    ctx.restore();
    const message = 'PAUSED';
    drawText(ctx, this.atlas, message, ctx.canvas.width / 2 - message.length * 12, ctx.canvas.height / 2 - 16, 3);
  }
}
