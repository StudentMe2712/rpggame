function makeMap(name, width, height, fill = 0) {
  return {
    name,
    width,
    height,
    tiles: Array(width * height).fill(fill),
    collision: [],
    palette: { 0: '#3b5d3b', 1: '#5c4632', 2: '#4e6aa6', 3: '#1d1f2b' },
    npcs: [],
    resources: [],
    chests: [],
    transitions: [],
    zones: [],
    interactives: [],
    encounters: []
  };
}

function buildVillage() {
  const m = makeMap('Бриар', 30, 20, 0);
  for (let x = 0; x < m.width; x++) {
    m.collision.push(x, (m.height - 1) * m.width + x);
  }
  for (let y = 0; y < m.height; y++) {
    m.collision.push(y * m.width, y * m.width + m.width - 1);
  }
  for (let y = 8; y <= 11; y++) {
    for (let x = 0; x < m.width; x++) m.tiles[y * m.width + x] = 1;
  }
  m.npcs = [
    { type: 'npc', id: 'Mirena', dialogueId: 'Mirena', x: 7, y: 7 },
    { type: 'npc', id: 'Mayor', dialogueId: 'Mayor', x: 13, y: 8 },
    { type: 'npc', id: 'Kael', dialogueId: 'Kael', x: 17, y: 9 },
    { type: 'npc', id: 'Rowan', dialogueId: 'Rowan', x: 10, y: 11 }
  ];
  m.chests = [{ type: 'chest', id: 'mayor_chest', x: 4, y: 5, locked: true, reward: 'HerbalCloak' }];
  m.transitions = [{ type: 'transition', x: 28, y: 10, toMap: 'forest', toX: 2, toY: 8 }];
  m.zones = [{ id: 'well', x: 20, y: 2, w: 4, h: 4 }];
  return m;
}

function buildForest() {
  const m = makeMap('Шепчущий Лес', 34, 22, 0);
  m.palette[0] = '#254427';
  m.palette[1] = '#3f6a3f';
  for (let i = 0; i < m.tiles.length; i += 9) m.tiles[i] = 1;
  for (let x = 0; x < m.width; x++) m.collision.push(x, (m.height - 1) * m.width + x);
  for (let y = 0; y < m.height; y++) m.collision.push(y * m.width, y * m.width + m.width - 1);
  m.resources = [
    { type: 'resource', id: 'herb1', itemId: 'LunarHerb', x: 8, y: 6 },
    { type: 'resource', id: 'herb2', itemId: 'LunarHerb', x: 12, y: 14 },
    { type: 'resource', id: 'herb3', itemId: 'LunarHerb', x: 24, y: 10 },
    { type: 'resource', id: 'herb4', itemId: 'LunarHerb', x: 28, y: 16 }
  ];
  m.transitions = [
    { type: 'transition', x: 1, y: 8, toMap: 'village', toX: 27, toY: 10 },
    { type: 'transition', x: 32, y: 18, toMap: 'ruins', toX: 2, toY: 9 }
  ];
  m.zones = [{ id: 'forest_clearing', x: 15, y: 4, w: 5, h: 4 }];
  m.encounters = ['AshWolf', 'MistSlime', 'PossessedRaven'];
  return m;
}

function buildRuins() {
  const m = makeMap('Руины Обсерватории', 28, 16, 3);
  m.palette = { 0: '#22263a', 1: '#3f4a6b', 2: '#75624a', 3: '#1d1f2b' };
  for (let y = 2; y < 14; y++) for (let x = 2; x < 12; x++) m.tiles[y * m.width + x] = 1;
  for (let y = 4; y < 14; y++) for (let x = 16; x < 26; x++) m.tiles[y * m.width + x] = 1;
  for (let x = 12; x < 16; x++) m.tiles[8 * m.width + x] = 2;
  m.tiles.forEach((t, i) => { if (t !== 1 && t !== 2) m.collision.push(i); });
  m.interactives = [{ type: 'lever', id: 'ruins_lever', x: 10, y: 12 }];
  m.transitions = [{ type: 'transition', x: 1, y: 9, toMap: 'forest', toX: 31, toY: 18 }];
  m.zones = [{ id: 'ruins_entry', x: 2, y: 8, w: 3, h: 2 }, { id: 'ruins_boss', x: 22, y: 8, w: 3, h: 3 }];
  m.encounters = ['CorruptedDruid'];
  return m;
}

export function getFallbackData() {
  return {
    items: [
      { id: 'SmallPotion', name: 'Малое зелье', type: 'consumable', effect: { heal: 25 } },
      { id: 'ManaDraught', name: 'Капля маны', type: 'consumable', effect: { restoreMp: 15 } },
      { id: 'AntiMist', name: 'Антитуман', type: 'consumable', effect: { cure: 'Blind' } },
      { id: 'LunarHerb', name: 'Лунная трава', type: 'material' },
      { id: 'BitterMoss', name: 'Горький мох', type: 'material' },
      { id: 'CrystalDust', name: 'Кристальная пыль', type: 'material' },
      { id: 'RustySword', name: 'Ржавый меч', type: 'equipment', slot: 'weapon', stats: { atk: 2 } },
      { id: 'ForestBow', name: 'Лесной лук', type: 'equipment', slot: 'weapon', stats: { atk: 1, spd: 1 } },
      { id: 'HerbalCloak', name: 'Травяной плащ', type: 'equipment', slot: 'armor', stats: { def: 1, maxMp: 5 } },
      { id: 'SparkCharm', name: 'Искровой талисман', type: 'equipment', slot: 'charm', stats: { maxMp: 1 } },
      { id: 'MayorKey', name: 'Ключ старосты', type: 'quest' },
      { id: 'MoonShard1', name: 'Осколок Луны', type: 'quest' }
    ],
    enemies: [
      { id: 'AshWolf', name: 'Пепельный Волк', hp: 38, atk: 9, def: 3, spd: 7, xp: 18, loot: [{ id: 'BitterMoss', chance: 0.6 }] },
      { id: 'MistSlime', name: 'Туманная Слизь', hp: 52, atk: 7, def: 5, spd: 3, xp: 16, loot: [{ id: 'CrystalDust', chance: 0.5 }] },
      { id: 'PossessedRaven', name: 'Одержимый Ворон', hp: 34, atk: 8, def: 2, spd: 8, xp: 17, loot: [{ id: 'ManaDraught', chance: 0.4 }] },
      { id: 'CorruptedDruid', name: 'Порченый Друид', hp: 68, atk: 11, def: 6, spd: 4, xp: 35, loot: [{ id: 'SparkCharm', chance: 0.6 }] },
      { id: 'HeartOfMist', name: 'Сердце Тумана', hp: 120, atk: 13, def: 6, spd: 5, xp: 80, loot: [{ id: 'CrystalDust', chance: 1.0 }] }
    ],
    quests: [
      { id: 'HerbsForMirena', title: 'Травы для Мирены', description: 'Соберите 3 LunarHerb и отнесите Мирене.' },
      { id: 'WhisperingWell', title: 'Шепчущий колодец', description: 'Подойдите к колодцу и победите туманную слизь.' },
      { id: 'RowanEscort', title: 'Сопровождение Роуэна', description: 'Проводите Роуэна до поляны в лесу и отбейте нападение.' },
      { id: 'BrokenSeal', title: 'Печать треснула', description: 'Каэль ведёт вас в Руины Обсерватории. Победите Сердце Тумана.' },
      { id: 'MayorsChest', title: 'Сундук старосты', description: 'Получите ключ у старосты и откройте сундук в складе.' }
    ],
    dialogues: {
      Mirena: { nodes: [
        { speaker: 'Мирена', text: 'Туман ест корни... Нужны 3 лунные травы. Поможешь?', choices: [{ text: 'Да, соберу.', action: 'accept_mirena' }, { text: 'Позже.', action: 'none' }] },
        { speaker: 'Мирена', text: 'Могу смешать 3 травы в зелье.', choices: [{ text: 'Сдать травы (квест)', action: 'mirena_turnin' }, { text: 'Скрафтить зелье', action: 'craft_potion' }, { text: 'Уйти', action: 'none' }] }
      ] },
      Mayor: { nodes: [{ speaker: 'Староста Гэлл', text: 'Возьми ключ. В сундуке плащ от сырости.', next: 1 }, { speaker: 'Староста Гэлл', text: 'Склад к северу. Будь осторожен.' }] },
      Rowan: { nodes: [{ speaker: 'Роуэн', text: 'Проводишь меня до поляны в Шепчущем Лесу?', choices: [{ text: 'Идём.', action: 'accept_rowan' }, { text: 'Сейчас занят.', action: 'none' }] }] },
      Kael: { nodes: [{ speaker: 'Сервит Каэль', text: 'Лунная Печать треснула. Орден... кхм, мне нужна твоя помощь.', next: 1 }, { speaker: 'Сервит Каэль', text: 'Иди в Руины Обсерватории и добудь Осколок Луны.' }] }
    },
    maps: {
      village: buildVillage(),
      forest: buildForest(),
      ruins: buildRuins()
    }
  };
}
