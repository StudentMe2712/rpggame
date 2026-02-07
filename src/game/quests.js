import { addItem, removeItem } from './inventory.js';

export class QuestLog {
  constructor(defs) {
    this.defs = defs;
    this.byId = Object.fromEntries(defs.map((q) => [q.id, { id: q.id, status: 'inactive', progress: {} }]));
  }
  load(saved = {}) {
    Object.entries(saved).forEach(([id, data]) => {
      if (this.byId[id]) this.byId[id] = data;
    });
  }
  get(id) { return this.byId[id]; }
  setStatus(id, status) { if (this.byId[id]) this.byId[id].status = status; }
  serialize() { return this.byId; }

  trigger(evt, ctx) {
    const q = this.byId;
    if (evt.type === 'talk' && evt.npcId === 'Kael' && q.BrokenSeal.status === 'inactive') q.BrokenSeal.status = 'active';
    if (evt.type === 'collect' && evt.itemId === 'LunarHerb' && q.HerbsForMirena.status === 'active') q.HerbsForMirena.progress.herbs = (q.HerbsForMirena.progress.herbs || 0) + 1;
    if (evt.type === 'talk' && evt.npcId === 'Mirena' && q.HerbsForMirena.status === 'inactive') q.HerbsForMirena.status = 'active';
    if (evt.type === 'turnin_mirena' && q.HerbsForMirena.status === 'active') {
      q.HerbsForMirena.status = 'completed';
      addItem(ctx.player.inventory, 'SmallPotion', 1);
      ctx.gainXp(20);
    }
    if (evt.type === 'enter_zone' && evt.zoneId === 'well' && q.WhisperingWell.status !== 'completed') q.WhisperingWell.status = 'active';
    if (evt.type === 'defeat' && evt.enemyId === 'MistSlime' && q.WhisperingWell.status === 'active') {
      q.WhisperingWell.status = 'completed'; addItem(ctx.player.inventory, 'AntiMist', 1);
    }
    if (evt.type === 'talk' && evt.npcId === 'Rowan' && q.RowanEscort.status === 'inactive') q.RowanEscort.status = 'active';
    if (evt.type === 'enter_zone' && evt.zoneId === 'forest_clearing' && q.RowanEscort.status === 'active') q.RowanEscort.progress.atClearing = true;
    if (evt.type === 'defeat' && evt.enemyId === 'AshWolf' && q.RowanEscort.status === 'active' && q.RowanEscort.progress.atClearing) {
      q.RowanEscort.status = 'completed'; addItem(ctx.player.inventory, 'ForestBow', 1);
    }
    if (evt.type === 'talk' && evt.npcId === 'Mayor' && q.MayorsChest.status === 'inactive') {
      q.MayorsChest.status = 'active'; addItem(ctx.player.inventory, 'MayorKey', 1);
    }
    if (evt.type === 'open_chest' && evt.chestId === 'mayor_chest' && q.MayorsChest.status === 'active') {
      q.MayorsChest.status = 'completed'; addItem(ctx.player.inventory, 'HerbalCloak', 1);
    }
    if (evt.type === 'enter_zone' && evt.zoneId === 'ruins_entry' && q.BrokenSeal.status === 'active') q.BrokenSeal.progress.inRuins = true;
    if (evt.type === 'defeat' && evt.enemyId === 'HeartOfMist' && q.BrokenSeal.status === 'active') {
      q.BrokenSeal.status = 'completed'; addItem(ctx.player.inventory, 'MoonShard1', 1);
    }
  }

  tryMirenaTurnin(player) {
    if (this.byId.HerbsForMirena.status !== 'active') return false;
    if ((player.inventory.LunarHerb || 0) < 3) return false;
    removeItem(player.inventory, 'LunarHerb', 3);
    return true;
  }

  list() {
    return this.defs.map((d) => ({ ...d, ...(this.byId[d.id] || {}) }));
  }
}
