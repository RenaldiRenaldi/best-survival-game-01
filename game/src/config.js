// Shared rules and logical canvas coordinates. No external assets or dependencies.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const STEP = 1 / 60;
export const CYCLE = 120;
export const WORLD = { width: 2400, height: 1800 };
export const HOME = { x: 1200, y: 900 };
export const ITEMS = ['wood', 'stone', 'berries', 'meat', 'torch', 'axe'];
export const RECIPES = [
  { kind: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, detail: 'Light, warmth & protection', key: '1' },
  { kind: 'wall', name: 'Wooden Wall', cost: { wood: 4 }, detail: 'Keep the pack outside', key: '2' },
  { kind: 'torch', name: 'Torch', cost: { wood: 2 }, detail: 'Carry a little daylight', key: '3' },
];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function nightAmount(time) {
  const phase = (time % CYCLE) / CYCLE;
  return clamp((phase - .5) / .12, 0, 1) * clamp((1 - phase) / .12, 0, 1);
}
