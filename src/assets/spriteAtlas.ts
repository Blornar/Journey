export interface SpriteFrame {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
  image: HTMLImageElement;
}

export interface SpriteSheetDef {
  key: string;
  url: string;
  tileWidth: number;
  tileHeight: number;
  names?: string[];
  columns?: number;
  rows?: number;
}

export class SpriteAtlas {
  private frames = new Map<string, SpriteFrame>();
  private sheets: SpriteSheetDef[];
  private fallback: boolean;

  constructor(sheets: SpriteSheetDef[], useFallback = false) {
    this.sheets = sheets;
    this.fallback = useFallback;
  }

  async load(): Promise<void> {
    await Promise.all(
      this.sheets.map(async (sheet) => {
        const image = await this.loadImage(sheet.url);
        if (!image && !this.fallback) {
          throw new Error(`Failed to load asset ${sheet.url}`);
        }
        if (!image) {
          return;
        }
        const columns = sheet.columns || Math.floor(image.width / sheet.tileWidth);
        const rows = sheet.rows || Math.floor(image.height / sheet.tileHeight);
        let idx = 0;
        for (let y = 0; y < rows; y++) {
          for (let x = 0; x < columns; x++) {
            const name = sheet.names?.[idx] || `${sheet.key}_${idx}`;
            this.frames.set(name, {
              name,
              x: x * sheet.tileWidth,
              y: y * sheet.tileHeight,
              width: sheet.tileWidth,
              height: sheet.tileHeight,
              image,
            });
            idx++;
          }
        }
      }),
    );
  }

  get(name: string): SpriteFrame | undefined {
    return this.frames.get(name);
  }

  draw(
    ctx: CanvasRenderingContext2D,
    name: string,
    dx: number,
    dy: number,
    dw?: number,
    dh?: number,
  ) {
    const frame = this.frames.get(name);
    if (!frame) {
      if (this.fallback) {
        const sheetKey = name.includes('_') ? name.split('_')[0] : 'fallback';
        const sheet = this.sheets.find((s) => s.key === sheetKey);
        const width = dw ?? sheet?.tileWidth ?? 16;
        const height = dh ?? sheet?.tileHeight ?? 16;
        ctx.fillStyle = '#3a8';
        ctx.fillRect(dx, dy, width, height);
      }
      return;
    }
    ctx.drawImage(
      frame.image,
      frame.x,
      frame.y,
      frame.width,
      frame.height,
      dx,
      dy,
      dw ?? frame.width,
      dh ?? frame.height,
    );
  }

  private loadImage(url: string): Promise<HTMLImageElement | null> {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = () => resolve(this.fallback ? null : null);
      img.src = url;
    });
  }
}
