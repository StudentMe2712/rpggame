import { Input } from './engine/input.js';
import { Renderer } from './engine/renderer.js';
import { GameStates } from './engine/state.js';
import { loadSave, writeSave } from './engine/save.js';
import { createPlayer, computeStats, gainXp } from './game/entities.js';
import { World } from './game/world.js';
import { BattleSystem } from './game/battle.js';
import { DialogueSystem } from './game/dialogue.js';
import { QuestLog } from './game/quests.js';
import { drawDialogue, drawHud, drawInventory, drawPause, drawQuestLog } from './game/ui.js';
import { hydrateMap } from './game/maps.js';
import { addItem, removeItem } from './game/inventory.js';
import { getFallbackData } from './data/fallback.js';

const canvas = document.getElementById('game');
const input = new Input();
const renderer = new Renderer(canvas);

function drawBootError(error) {
  renderer.clear('#2b0e14');
  renderer.panel(8, 8, 304, 82, 'Ошибка загрузки');
  renderer.text('Не удалось запустить игру.', 14, 26, '#ffd2d2');
  renderer.text('Проверьте запуск через static server.', 14, 38, '#ffd2d2');
  renderer.text(String((error && error.message) || error).slice(0, 48), 14, 50, '#ffd2d2');
}

async function loadJson(relPath) {
  const base = new URL('.', window.location.href);
  const candidates = [
    new URL(`./data/${relPath}`, import.meta.url),
    new URL(`./src/data/${relPath}`, base),
    new URL(`src/data/${relPath}`, base),
    new URL(`/src/data/${relPath}`, window.location.origin)
  ];

  let lastError = null;
  for (const url of candidates) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`${r.status} ${r.statusText}`);
      return await r.json();
    } catch (e) {
      lastError = e;
    }
  }

  throw new Error(`Failed to load ${relPath}: ${(lastError && lastError.message) || 'unknown error'}`);
}

async function init() {
  let itemsData;
  let enemiesData;
  let questsData;
  let dialoguesData;
  let village;
  let forest;
  let ruins;

  try {
    [itemsData, enemiesData, questsData, dialoguesData, village, forest, ruins] = await Promise.all([
      loadJson('items.json'),
      loadJson('enemies.json'),
      loadJson('quests.json'),
      loadJson('dialogues.json'),
      loadJson('maps/village.json'),
      loadJson('maps/forest.json'),
      loadJson('maps/ruins.json')
    ]);
  } catch (err) {
    console.warn('JSON data unavailable, using embedded fallback:', err);
    const fallback = getFallbackData();
    itemsData = fallback.items;
    enemiesData = fallback.enemies;
    questsData = fallback.quests;
    dialoguesData = fallback.dialogues;
    village = fallback.maps.village;
    forest = fallback.maps.forest;
    ruins = fallback.maps.ruins;
  }
  const itemsById = Object.fromEntries(itemsData.map((i) => [i.id, i]));
  const enemiesById = Object.fromEntries(enemiesData.map((e) => [e.id, e]));

  let player = createPlayer();
  const questLog = new QuestLog(questsData);
  const world = new World({ village: hydrateMap(village), forest: hydrateMap(forest), ruins: hydrateMap(ruins) }, dialoguesData, questLog);
  const dialogue = new DialogueSystem(dialoguesData);
  const battle = new BattleSystem(enemiesById, itemsById);

  let state = GameStates.WORLD;
  let invSel = 0;

  const save = loadSave();
  if (save) {
    try {
      player = { ...player, ...save.player, base: { ...player.base, ...((save.player && save.player.base) || {}) }, inventory: (save.player && save.player.inventory) || player.inventory };
      player.equipment = (save.player && save.player.equipment) || player.equipment;
      world.chestsOpened = save.chestsOpened || {};
      world.flags = save.flags || world.flags;
      world.restoreResources(save.resourcesCollected || {});
      questLog.load(save.quests);
    } catch {
      console.warn('Bad save format, ignoring.');
    }
  }

  function trigger(evt) {
    questLog.trigger(evt, { player, gainXp: (xp) => gainXp(player, xp) });
    if (evt.type === 'enter_zone' && evt.zoneId === 'well' && questLog.get('WhisperingWell').status === 'active') startBattle('MistSlime');
    if (evt.type === 'enter_zone' && evt.zoneId === 'forest_clearing' && questLog.get('RowanEscort').status === 'active') startBattle('AshWolf');
    if (evt.type === 'enter_zone' && evt.zoneId === 'ruins_boss' && questLog.get('BrokenSeal').status === 'active') startBattle('HeartOfMist');
  }

  function startBattle(enemyId) {
    state = GameStates.BATTLE;
    battle.start(enemyId, computeStats(player, itemsById));
  }

  function executeDialogueAction(action) {
    if (!action) return;
    if (action === 'mirena_turnin') {
      if (questLog.tryMirenaTurnin(player)) {
        trigger({ type: 'turnin_mirena' });
        world.toast('Мирена: Вот зелье за травы.');
      } else world.toast('Нужно 3 LunarHerb.');
    }
    if (action === 'craft_potion') {
      if ((player.inventory.LunarHerb || 0) >= 3) {
        removeItem(player.inventory, 'LunarHerb', 3);
        addItem(player.inventory, 'SmallPotion', 1);
        world.toast('Скрафчено: SmallPotion');
      } else world.toast('Недостаточно трав.');
    }
  }

  function openNpcDialogue(def) {
    dialogue.active = def;
    dialogue.index = 0;
    dialogue.choice = 0;
    state = GameStates.DIALOGUE;
  }

  function saveNow() {
    writeSave({
      player,
      quests: questLog.serialize(),
      chestsOpened: world.chestsOpened,
      flags: world.flags,
      resourcesCollected: world.serializeResources()
    });
  }

  function update() {
    const stats = computeStats(player, itemsById);
    if (input.wasPressed('escape')) {
      if ([GameStates.INVENTORY, GameStates.QUESTLOG, GameStates.DIALOGUE, GameStates.PAUSE].includes(state)) state = GameStates.WORLD;
      else if (state === GameStates.WORLD) state = GameStates.PAUSE;
    }
    if (state === GameStates.WORLD) {
      if (input.wasPressed('inventory')) state = GameStates.INVENTORY;
      else if (input.wasPressed('questlog')) state = GameStates.QUESTLOG;
      const res = world.update(player, input, openNpcDialogue, trigger);
      if (res && res.battle) startBattle(res.battle);
    } else if (state === GameStates.DIALOGUE) {
      const node = dialogue.currentNode();
      if (node && node.choices) {
        if (input.wasPressed('up')) dialogue.choose(-1);
        if (input.wasPressed('down')) dialogue.choose(1);
      }
      if (input.wasPressed('interact')) {
        const out = dialogue.advance();
        executeDialogueAction(out.action);
        if (out.done) {
          dialogue.stop();
          state = GameStates.WORLD;
        }
      }
    } else if (state === GameStates.BATTLE) {
      const out = battle.input(input, player, stats);
      if (out && out.end === 'win') {
        gainXp(player, out.xp);
        trigger({ type: 'defeat', enemyId: out.enemyId });
        world.toast(out.log);
        battle.tickStatuses(player);
        state = GameStates.WORLD;
      }
      if (out && out.end === 'lose') {
        player.hp = stats.maxHp;
        player.mp = stats.maxMp;
        player.mapId = 'village';
        player.x = 5;
        player.y = 7;
        world.toast('Вы очнулись в Бриаре.');
        state = GameStates.WORLD;
      }
      if (out && out.end === 'flee') state = GameStates.WORLD;
    } else if (state === GameStates.INVENTORY) {
      const ids = Object.keys(player.inventory);
      if (ids.length > 0) {
        if (input.wasPressed('up')) invSel = (invSel - 1 + ids.length) % ids.length;
        if (input.wasPressed('down')) invSel = (invSel + 1) % ids.length;
        if (input.wasPressed('interact')) {
          const id = ids[invSel];
          const item = itemsById[id];
          if (!item) return;
          if (item.type === 'consumable') {
            if (item.effect && item.effect.heal) player.hp = Math.min(stats.maxHp, player.hp + item.effect.heal);
            if (item.effect && item.effect.restoreMp) player.mp = Math.min(stats.maxMp, player.mp + item.effect.restoreMp);
            if (item.effect && item.effect.cure) delete player.status[item.effect.cure.toLowerCase()];
            removeItem(player.inventory, id, 1);
          }
          if (item.type === 'equipment') {
            if (item.slot === 'weapon') player.equipment.weapon = id;
            if (item.slot === 'armor') player.equipment.armor = id;
            if (item.slot === 'charm') player.equipment.charm = id;
          }
        }
      }
    }

    renderer.clear();
    if (state === GameStates.BATTLE) battle.draw(renderer, player, stats);
    else {
      world.draw(renderer, player);
      drawHud(renderer, player, stats, state, world.map(player.mapId).name);
      if (state === GameStates.DIALOGUE) drawDialogue(renderer, dialogue);
      if (state === GameStates.INVENTORY) drawInventory(renderer, player, itemsById, invSel);
      if (state === GameStates.QUESTLOG) drawQuestLog(renderer, questLog.list());
      if (state === GameStates.PAUSE) drawPause(renderer);
    }

    saveNow();
    input.endFrame();
    requestAnimationFrame(update);
  }

  requestAnimationFrame(update);
}

window.addEventListener('unhandledrejection', (event) => drawBootError(event.reason));
init().catch((e) => drawBootError(e));
