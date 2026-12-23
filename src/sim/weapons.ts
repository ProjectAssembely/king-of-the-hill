// Every weapon as data. Pushes only: nothing in this game does damage. Every one of them,
// the starting glove included, fires something you can see.

export interface Weapon {
  id: string;
  name: string;
  color: number;
  ammo: number;
  /** Seconds between shots. */
  cd: number;
  /** Sideways and upward speed given to whoever is hit. */
  knock: number;
  lift: number;
  /** How likely it is to be the next drop. */
  weight: number;
  /** Useful distance, also used by the NPCs to pick their moment. */
  range: number;
  speed: number;
  grav: number;
  /** Size against walls and ground. */
  r: number;
  /** Size against players, when that is bigger. */
  reach?: number;
  splash?: number;
  count?: number;
  spread?: number;
  bounces?: number;
  life?: number;
  pierce?: boolean;
  homing?: boolean;
  frozen?: number;
  bubble?: number;
  stun?: number;
  pull?: boolean;
  hole?: boolean;
}

export const WEAPONS: Weapon[] = [
  { id: 'glove', name: 'Spring Glove', color: 0xe8483f, ammo: Infinity, cd: 0.5, knock: 12.5, lift: 5.5, weight: 0, range: 4.6, speed: 27, grav: 0, r: 0.22, reach: 0.6, life: 0.16 },
  { id: 'chicken', name: 'Rubber Chicken Launcher', color: 0xffd23f, ammo: 8, cd: 0.55, knock: 17, lift: 7.5, weight: 10, range: 24, speed: 27, grav: 17, r: 0.32, splash: 3.6, bounces: 3, life: 3 },
  { id: 'banana', name: 'Banana Blaster', color: 0xffe14d, ammo: 42, cd: 0.1, knock: 4.8, lift: 1.3, weight: 10, range: 24, speed: 44, grav: 3, r: 0.18, spread: 0.035, life: 0.9, stun: 0.18 },
  { id: 'popcorn', name: 'Popcorn Shotgun', color: 0xfff0c2, ammo: 8, cd: 0.8, knock: 4.6, lift: 1.5, weight: 10, range: 10, speed: 40, grav: 6, r: 0.2, count: 9, spread: 0.13, life: 0.5 },
  { id: 'melon', name: 'Melon Mortar', color: 0x3fae55, ammo: 4, cd: 1.1, knock: 25, lift: 10.5, weight: 7, range: 22, speed: 24, grav: 21, r: 0.45, splash: 6.5, life: 5 },
  { id: 'pie', name: 'Pie Cannon', color: 0xf6c9a0, ammo: 9, cd: 0.45, knock: 18, lift: 6.5, weight: 9, range: 24, speed: 34, grav: 9, r: 0.34, life: 2.5 },
  { id: 'duck', name: 'Homing Duck', color: 0xffc400, ammo: 4, cd: 1.0, knock: 20, lift: 8.5, weight: 7, range: 30, speed: 15, grav: 0, r: 0.36, splash: 4, life: 4.5, homing: true },
  { id: 'bowling', name: 'Bowling Bazooka', color: 0x5b4bd6, ammo: 4, cd: 0.9, knock: 24, lift: 7.5, weight: 7, range: 24, speed: 27, grav: 24, r: 0.5, bounces: 99, life: 3, pierce: true },
  { id: 'plunger', name: 'Plunger Yanker', color: 0xc8502e, ammo: 7, cd: 0.8, knock: 23, lift: 8.5, weight: 8, range: 26, speed: 48, grav: 4, r: 0.3, life: 1.2, pull: true },
  { id: 'bubble', name: 'Bubble Gun', color: 0x8fe3ff, ammo: 8, cd: 0.6, knock: 7, lift: 2, weight: 7, range: 18, speed: 18, grav: 0, r: 0.5, life: 1.6, bubble: 2.2 },
  { id: 'freeze', name: 'Freeze Pop Ray', color: 0x5fb8ff, ammo: 8, cd: 0.6, knock: 8, lift: 1.5, weight: 7, range: 28, speed: 60, grav: 0, r: 0.25, life: 1, frozen: 1.7 },
  { id: 'blower', name: 'Leaf Blower', color: 0xff8a3d, ammo: 50, cd: 0.09, knock: 3.4, lift: 0.9, weight: 8, range: 12, speed: 27, grav: 0, r: 0.2, reach: 0.95, spread: 0.07, life: 0.45, pierce: true, stun: 0.16 },
  { id: 'boombox', name: 'Boom Box', color: 0xe84fa8, ammo: 6, cd: 0.9, knock: 22, lift: 8, weight: 7, range: 16, speed: 30, grav: 0, r: 0.25, reach: 1.7, life: 0.6, pierce: true },
  { id: 'tuna', name: 'Tuna Launcher', color: 0x5f8fb8, ammo: 6, cd: 0.7, knock: 21, lift: 8.5, weight: 8, range: 22, speed: 31, grav: 13, r: 0.35, reach: 0.7, bounces: 1, life: 2.5 },
  { id: 'hole', name: 'Black Hole in a Jar', color: 0x7a3cff, ammo: 2, cd: 1.2, knock: 24, lift: 11, weight: 4, range: 22, speed: 22, grav: 18, r: 0.35, splash: 7, life: 4, hole: true },
  { id: 'piano', name: 'Piano Launcher', color: 0x6b4a35, ammo: 3, cd: 1.3, knock: 26, lift: 11, weight: 5, range: 22, speed: 24, grav: 20, r: 0.75, splash: 6, life: 5 },
  { id: 'png', name: 'gun.png', color: 0xffffff, ammo: 12, cd: 0.32, knock: 13, lift: 4.5, weight: 9, range: 30, speed: 62, grav: 0, r: 0.2, reach: 0.35, life: 0.9 },
  { id: 'slipper', name: 'THE SLIPPER', color: 0xff5fa2, ammo: 3, cd: 0.8, knock: 62, lift: 17, weight: 2.2, range: 34, speed: 46, grav: 3, r: 0.6, life: 2, pierce: true, stun: 2 },
];

export const GLOVE = 0;
export const weaponIndex = (id: string) => WEAPONS.findIndex((w) => w.id === id);
export const SLIPPER = weaponIndex('slipper');
export const PIE = weaponIndex('pie');

/** Picks an ordinary drop by weight. The Slipper never comes from here: see Game. */
export function rollWeapon(rand: () => number): number {
  const weight = (w: Weapon, i: number) => (i === SLIPPER ? 0 : w.weight);
  let roll = rand() * WEAPONS.reduce((s, w, i) => s + weight(w, i), 0);
  for (let i = 0; i < WEAPONS.length; i++) {
    roll -= weight(WEAPONS[i], i);
    if (roll < 0) return i;
  }
  return 1;
}
