import { loadAtlas } from './assets';
import { Game } from './game/game';
import { LevelScene } from './game/levelScene';
import { Player } from './game/player';
import { SceneManager } from './game/sceneManager';
import { AudioSystem } from './systems/audio';
import { InputSystem } from './systems/input';
import { getLevel } from './levels';

async function boot() {
  const canvas = document.getElementById('game') as HTMLCanvasElement;
  if (!canvas) throw new Error('Canvas not found');
  const params = new URLSearchParams(location.search);
  const fallback = params.get('fallback') === '1';
  const atlas = await loadAtlas(fallback);
  const input = new InputSystem();
  const audio = new AudioSystem();
  const player = new Player(input);
  const scene = new LevelScene(atlas, input, audio, player, getLevel, 0);
  const manager = new SceneManager(scene);
  new Game(canvas, manager);
}

boot();
