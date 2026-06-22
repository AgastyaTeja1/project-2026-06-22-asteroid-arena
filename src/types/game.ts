export interface GameConfig {
  width: number;
  height: number;
  initialLives: number;
  initialAsteroidCount: number;
}

export const DEFAULT_CONFIG: GameConfig = {
  width: 900,
  height: 650,
  initialLives: 3,
  initialAsteroidCount: 4,
};

export enum GameStatus {
  MENU = 'MENU',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAME_OVER = 'GAME_OVER',
  LEVEL_TRANSITION = 'LEVEL_TRANSITION',
}

export enum AsteroidSize {
  LARGE = 'LARGE',
  MEDIUM = 'MEDIUM',
  SMALL = 'SMALL',
}

export enum PowerUpType {
  RAPID_FIRE = 'RAPID_FIRE',
  SPREAD_SHOT = 'SPREAD_SHOT',
  SHIELD = 'SHIELD',
  TIME_WARP = 'TIME_WARP',
  EXTRA_LIFE = 'EXTRA_LIFE',
}

export enum UFOSize {
  LARGE = 'LARGE',
  SMALL = 'SMALL',
}

export interface ScoreEntry {
  score: number;
  level: number;
  date: string;
}

export const ASTEROID_SCORE: Record<AsteroidSize, number> = {
  [AsteroidSize.LARGE]: 20,
  [AsteroidSize.MEDIUM]: 50,
  [AsteroidSize.SMALL]: 100,
};

export const UFO_SCORE: Record<UFOSize, number> = {
  [UFOSize.LARGE]: 200,
  [UFOSize.SMALL]: 1000,
};

export const ASTEROID_RADIUS: Record<AsteroidSize, number> = {
  [AsteroidSize.LARGE]: 44,
  [AsteroidSize.MEDIUM]: 24,
  [AsteroidSize.SMALL]: 12,
};

export const ASTEROID_SPEED: Record<AsteroidSize, number> = {
  [AsteroidSize.LARGE]: 55,
  [AsteroidSize.MEDIUM]: 90,
  [AsteroidSize.SMALL]: 130,
};
