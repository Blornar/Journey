export type KeyState = 'idle' | 'pressed' | 'held' | 'released';

const KEY_BINDINGS: Record<string, string> = {
  ArrowLeft: 'left',
  ArrowRight: 'right',
  ArrowUp: 'up',
  ArrowDown: 'down',
  a: 'left',
  d: 'right',
  w: 'up',
  s: 'down',
  ' ': 'jump',
  k: 'jump',
  r: 'restart',
  Escape: 'pause',
  p: 'pause',
};

export class InputSystem {
  private keyStates = new Map<string, KeyState>();

  constructor() {
    window.addEventListener('keydown', (e) => this.onKeyDown(e));
    window.addEventListener('keyup', (e) => this.onKeyUp(e));
  }

  update() {
    for (const [key, state] of this.keyStates.entries()) {
      if (state === 'pressed') {
        this.keyStates.set(key, 'held');
      } else if (state === 'released') {
        this.keyStates.set(key, 'idle');
      }
    }
  }

  consume(name: string): boolean {
    if (this.keyStates.get(name) === 'pressed') {
      this.keyStates.set(name, 'held');
      return true;
    }
    return false;
  }

  isDown(name: string): boolean {
    const state = this.keyStates.get(name);
    return state === 'pressed' || state === 'held';
  }

  wasPressed(name: string): boolean {
    return this.keyStates.get(name) === 'pressed';
  }

  wasReleased(name: string): boolean {
    return this.keyStates.get(name) === 'released';
  }

  private onKeyDown(event: KeyboardEvent) {
    const binding = KEY_BINDINGS[event.key] || KEY_BINDINGS[event.key.toLowerCase()];
    if (!binding) {
      return;
    }
    if (this.keyStates.get(binding) === 'held' || this.keyStates.get(binding) === 'pressed') {
      return;
    }
    this.keyStates.set(binding, 'pressed');
    event.preventDefault();
  }

  private onKeyUp(event: KeyboardEvent) {
    const binding = KEY_BINDINGS[event.key] || KEY_BINDINGS[event.key.toLowerCase()];
    if (!binding) {
      return;
    }
    this.keyStates.set(binding, 'released');
    event.preventDefault();
  }
}
