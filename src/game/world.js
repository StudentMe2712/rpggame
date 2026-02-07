import { TILE_SIZE, clamp, pick } from '../engine/utils.js';

export class World {
  constructor(maps, dialogues, questLog) {
    this.maps = maps;
    this.dialogues = dialogues;
    this.questLog = questLog;
    this.camera = { x: 0, y: 0 };
    this.chestsOpened = {};
    this.flags = { ruinsLever: false };
    this.encounterSteps = 0;
    this.message = '';
    this.messageTimer = 0;
    this.drawCtx = null;
  }
  map(id) { return this.maps[id]; }
  tileBlocked(map, tx, ty) {
    if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return true;
    return map.collision.includes(ty * map.width + tx);
  }
  update(player, input, openDialogue, triggerEvent) {
    const map = this.map(player.mapId);
    let dx = (input.isHeld('right') ? 1 : 0) - (input.isHeld('left') ? 1 : 0);
    let dy = (input.isHeld('down') ? 1 : 0) - (input.isHeld('up') ? 1 : 0);
    if (dx && dy) dy = 0;
    if (dx || dy) {
      const nx = player.x + dx * 0.08;
      const ny = player.y + dy * 0.08;
      if (!this.tileBlocked(map, Math.floor(nx), Math.floor(player.y))) player.x = nx;
      if (!this.tileBlocked(map, Math.floor(player.x), Math.floor(ny))) player.y = ny;
      this.encounterSteps += 1;
    }
    this.camera.x = clamp(player.x * TILE_SIZE - 160, 0, map.width * TILE_SIZE - 320);
    this.camera.y = clamp(player.y * TILE_SIZE - 90, 0, map.height * TILE_SIZE - 180);
    this.checkZones(player, triggerEvent);

    if (this.messageTimer > 0) this.messageTimer -= 1;

    if (input.wasPressed('interact')) {
      const action = this.findInteraction(player);
      if (action && action.type === 'npc') {
        triggerEvent({ type: 'talk', npcId: action.id });
        openDialogue(this.dialogues[action.dialogueId], action.id);
      }
      if (action && action.type === 'resource' && !action.collected) {
        action.collected = true;
        player.inventory[action.itemId] = (player.inventory[action.itemId] || 0) + 1;
        triggerEvent({ type: 'collect', itemId: action.itemId });
        this.toast(`Получено: ${action.itemId}`);
      }
      if (action && action.type === 'chest') {
        if (this.chestsOpened[action.id]) this.toast('Сундук уже пуст.');
        else if (action.locked && !player.inventory.MayorKey) this.toast('Сундук заперт. Нужен ключ.');
        else {
          this.chestsOpened[action.id] = true;
          if (action.locked) delete player.inventory.MayorKey;
          player.inventory[action.reward] = (player.inventory[action.reward] || 0) + 1;
          triggerEvent({ type: 'open_chest', chestId: action.id });
          this.toast(`В сундуке: ${action.reward}`);
        }
      }
      if (action && action.type === 'transition') {
        player.mapId = action.toMap;
        player.x = action.toX;
        player.y = action.toY;
      }
      if (action && action.type === 'lever') {
        this.flags.ruinsLever = true;
        this.toast('Слышен скрежет двери...');
      }
    }
    if (this.encounterSteps > 80 && map.encounters && map.encounters.length) {
      this.encounterSteps = 0;
      if (Math.random() < 0.35) return { battle: pick(map.encounters) };
    }
    return null;
  }
  toast(msg) { this.message = msg; this.messageTimer = 180; }

  checkZones(player, triggerEvent) {
    const map = this.map(player.mapId);
    map.zones.forEach((z) => {
      if (player.x >= z.x && player.x <= z.x + z.w && player.y >= z.y && player.y <= z.y + z.h) {
        triggerEvent({ type: 'enter_zone', zoneId: z.id });
      }
    });
  }

  findInteraction(player) {
    const map = this.map(player.mapId);
    const px = player.x; const py = player.y;
    const all = [...map.npcs, ...map.resources, ...map.chests, ...map.transitions, ...(map.interactives || [])];
    return all.find((obj) => Math.hypot(obj.x - px, obj.y - py) < 1.2);
  }

  draw(r, player) {
    const map = this.map(player.mapId);
    r.clear('#081018');
    const c = r.ctx;
    this.drawCtx = c;
    const sx = Math.floor(this.camera.x / TILE_SIZE);
    const sy = Math.floor(this.camera.y / TILE_SIZE);
    const ex = sx + 22; const ey = sy + 13;
    for (let y = sy; y < ey; y++) for (let x = sx; x < ex; x++) {
      if (x < 0 || y < 0 || x >= map.width || y >= map.height) continue;
      const t = map.tiles[y * map.width + x];
      c.fillStyle = map.palette[t] || '#222';
      c.fillRect(x * TILE_SIZE - this.camera.x, y * TILE_SIZE - this.camera.y, TILE_SIZE, TILE_SIZE);
    }
    map.resources.filter((n) => !n.collected).forEach((n) => this.dot(n, '#78ff8b'));
    map.npcs.forEach((n) => this.dot(n, '#ffd87e'));
    map.chests.forEach((n) => this.dot(n, '#c6a15f'));
    map.transitions.forEach((n) => this.dot(n, '#8fe7ff'));
    (map.interactives || []).forEach((n) => this.dot(n, '#ff8ff3'));
    c.fillStyle = '#d3f4ff';
    c.fillRect(player.x * TILE_SIZE - this.camera.x - 4, player.y * TILE_SIZE - this.camera.y - 6, 8, 12);

    if (this.messageTimer > 0) {
      r.panel(8, 154, 304, 18);
      r.text(this.message, 14, 166);
    }
  }
  dot(obj, color) {
    const c = this.drawCtx;
    if (!c) return;
    c.fillStyle = color;
    c.fillRect(obj.x * TILE_SIZE - this.camera.x - 2, obj.y * TILE_SIZE - this.camera.y - 2, 4, 4);
  }

  serializeResources() {
    const out = {};
    Object.entries(this.maps).forEach(([mapId, map]) => {
      out[mapId] = map.resources.filter((r) => r.collected).map((r) => r.id);
    });
    return out;
  }

  restoreResources(saved = {}) {
    Object.entries(this.maps).forEach(([mapId, map]) => {
      const collected = new Set(saved[mapId] || []);
      map.resources.forEach((r) => {
        r.collected = collected.has(r.id);
      });
    });
  }
}
