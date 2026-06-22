export interface InputState {
  rotateLeft: boolean;
  rotateRight: boolean;
  thrust: boolean;
  shoot: boolean;
  pause: boolean;
  start: boolean;
  mute: boolean;
}

export class InputHandler {
  private keys: Set<string> = new Set();
  private justPressed: Set<string> = new Set();
  private justReleased: Set<string> = new Set();

  constructor() {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
  }

  private onKeyDown = (e: KeyboardEvent): void => {
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)
    ) {
      e.preventDefault();
    }
    if (!this.keys.has(e.key)) {
      this.justPressed.add(e.key);
    }
    this.keys.add(e.key);
  };

  private onKeyUp = (e: KeyboardEvent): void => {
    this.keys.delete(e.key);
    this.justReleased.add(e.key);
  };

  getState(): InputState {
    return {
      rotateLeft: this.keys.has('ArrowLeft') || this.keys.has('a') || this.keys.has('A'),
      rotateRight: this.keys.has('ArrowRight') || this.keys.has('d') || this.keys.has('D'),
      thrust: this.keys.has('ArrowUp') || this.keys.has('w') || this.keys.has('W'),
      shoot: this.keys.has(' ') || this.keys.has('ArrowDown') || this.keys.has('s') || this.keys.has('S'),
      pause: this.wasJustPressed('p') || this.wasJustPressed('P') || this.wasJustPressed('Escape'),
      start: this.wasJustPressed('Enter') || this.wasJustPressed(' '),
      mute: this.wasJustPressed('m') || this.wasJustPressed('M'),
    };
  }

  wasJustPressed(key: string): boolean {
    return this.justPressed.has(key);
  }

  clearFrame(): void {
    this.justPressed.clear();
    this.justReleased.clear();
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
  }
}
