// Shared rules and logical canvas coordinates. No external assets or dependencies.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const STEP = 1 / 60;
export const CYCLE = 120;
export const WORLD = { width: 2400, height: 1800 };
export const HOME = { x: 1200, y: 900 };
export const ITEMS = ['wood', 'stone', 'berries', 'meat', 'torch', 'axe', 'fish'];
export const RECIPES = [
  { kind: 'tent', name: 'Tent', cost: { wood: 6, stone: 2 }, detail: 'Shelter & restorative rest', key: '1' },
  { kind: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, detail: 'Light, warmth & protection', key: '2' },
  { kind: 'wall', name: 'Wooden Wall', cost: { wood: 4 }, detail: 'Keep the pack outside', key: '3' },
  { kind: 'torch', name: 'Torch', cost: { wood: 2 }, detail: 'Carry a little daylight', key: '4' },
  { kind: 'snare', name: 'Snare Trap', cost: { wood: 3, stone: 1 }, detail: 'Catch rabbits · E to collect', key: '1' },
  { kind: 'spike', name: 'Spike Trap', cost: { wood: 4, stone: 2 }, detail: '2 damage · 3 charges · repair', key: '2' },
  { kind: 'rack', name: 'Drying Rack', cost: { wood: 4, stone: 1 }, detail: 'E load berry · dry for 32 hunger', key: '3' },
  { kind: 'chest', name: 'Storage Chest', cost: { wood: 5, stone: 1 }, detail: 'E store · Shift+E withdraw', key: '4' },
  { kind: 'lantern', name: 'Rain Lantern', cost: { wood: 3, stone: 2, iron: 1 }, detail: 'Portable safe light · rain-proof', key: '1' },
  { kind: 'workbench', name: 'Workbench', cost: { wood: 5, stone: 3 }, detail: 'Unlock Iron Axe forging', key: '2' },
];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function nightAmount(time) {
  const phase = (time % CYCLE) / CYCLE;
  return clamp((phase - .5) / .12, 0, 1) * clamp((1 - phase) / .12, 0, 1);
}
