// Shared rules and logical canvas coordinates. No external assets or dependencies.
export const WIDTH = 1280;
export const HEIGHT = 720;
export const STEP = 1 / 60;
export const CYCLE = 120;
export const WORLD = { width: 2400, height: 1800 };
export const HOME = { x: 1200, y: 900 };
export const ITEMS = ['wood', 'stone', 'berries', 'meat', 'torch', 'axe', 'fish'];
export const RECIPES = [
  { kind: 'house', name: 'Wooden House', cost: { wood: 6, stone: 2 }, detail: 'Village shelter · E to rest' },
  { kind: 'campfire', name: 'Campfire', cost: { wood: 5, stone: 3 }, detail: 'Light, warmth & protection' },
  { kind: 'wall', name: 'Wooden Wall', cost: { wood: 4 }, detail: '30 HP · blocks the pack' },
  { kind: 'stonewall', name: 'Stone Wall', cost: { wood: 4, stone: 6 }, detail: '80 HP · reinforced stone' },
  { kind: 'concrete', name: 'Concrete Wall', cost: { wood: 6, stone: 10 }, detail: '150 HP · strongest village defense' },
  { kind: 'torch', name: 'Torch', cost: { wood: 2 }, detail: 'Carry a little daylight' },
  { kind: 'snare', name: 'Snare Trap', cost: { wood: 3, stone: 1 }, detail: 'Catch rabbits · E to collect' },
  { kind: 'spike', name: 'Spike Trap', cost: { wood: 4, stone: 2 }, detail: '2 damage · 3 charges · repair' },
  { kind: 'rack', name: 'Drying Rack', cost: { wood: 4, stone: 1 }, detail: 'E load berry · dry for 32 hunger' },
  { kind: 'chest', name: 'Storage Chest', cost: { wood: 5, stone: 1 }, detail: 'E store · Shift+E withdraw' },
  { kind: 'lantern', name: 'Rain Lantern', cost: { wood: 3, stone: 2, iron: 1 }, detail: 'Portable safe light · rain-proof' },
  { kind: 'workbench', name: 'Workbench', cost: { wood: 5, stone: 3 }, detail: 'Unlock Iron Axe forging' },
];
export const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export function nightAmount(time) {
  const phase = (time % CYCLE) / CYCLE;
  return clamp((phase - .5) / .12, 0, 1) * clamp((1 - phase) / .12, 0, 1);
}
