export interface LevelDef {
  name: string;
  tileSize: number;
  width: number;
  height: number;
  playerStart: { x: number; y: number };
  tiles: string[];
  objects: Array<{ type: string; x: number; y: number; [k: string]: any }>;
  enemies: Array<{ type: string; x: number; y: number; patrol?: [number, number] }>;
  exits: Array<{ x: number; y: number }>;
  collectibles: Array<{ type: string; x: number; y: number }>;
  triggers?: Array<{ type: string; x: number; y: number; target?: string }>;
}

export type TileCode =
  | 'empty'
  | 'solid'
  | 'ladder'
  | 'spike'
  | 'lava'
  | 'door'
  | 'crumble'
  | 'moving'
  | 'breakable'
  | 'exit';

export interface TileInfo {
  code: TileCode;
  x: number;
  y: number;
}
