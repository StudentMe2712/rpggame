export const TILE_SIZE = 16;
export const BASE_WIDTH = 320;
export const BASE_HEIGHT = 180;

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
export const chance = (p) => Math.random() < p;
export const uid = () => `${Date.now()}-${Math.floor(Math.random() * 1e6)}`;
