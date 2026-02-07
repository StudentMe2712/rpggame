import { clamp } from '../engine/utils.js';

export function createPlayer() {
  return {
    name: 'Странник',
    mapId: 'village',
    x: 5, y: 7,
    base: { maxHp: 80, maxMp: 24, atk: 8, def: 4, spd: 5 },
    hp: 80, mp: 24,
    level: 1, xp: 0,
    status: {},
    equipment: { weapon: 'RustySword', armor: null, charm: null },
    inventory: { SmallPotion: 2, ManaDraught: 1, LunarHerb: 0 }
  };
}

export function computeStats(player, itemsById) {
  const total = { ...player.base };
  Object.values(player.equipment).forEach((eq) => {
    if (!eq || !itemsById[eq]) return;
    const mod = itemsById[eq].stats || {};
    for (const k of Object.keys(mod)) total[k] = (total[k] || 0) + mod[k];
  });
  if (total.maxHp === undefined || total.maxHp === null) total.maxHp = player.base.maxHp;
  if (total.maxMp === undefined || total.maxMp === null) total.maxMp = player.base.maxMp;
  player.hp = clamp(player.hp, 0, total.maxHp);
  player.mp = clamp(player.mp, 0, total.maxMp);
  return total;
}

export function gainXp(player, amount) {
  player.xp += amount;
  const next = player.level * 35;
  if (player.xp >= next) {
    player.xp -= next;
    player.level += 1;
    player.base.maxHp += 10;
    player.base.maxMp += 4;
    player.base.atk += 2;
    player.base.def += 1;
    player.base.spd += 1;
    player.hp = player.base.maxHp;
    player.mp = player.base.maxMp;
  }
}
