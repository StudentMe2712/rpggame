import { chance, clamp } from '../engine/utils.js';
import { addItem, removeItem } from './inventory.js';

const menu = ['Attack', 'Skill', 'Item', 'Flee'];
const skills = ['Spark', 'Roots', 'Heal'];

export class BattleSystem {
  constructor(enemies, items) {
    this.enemies = enemies;
    this.items = items;
    this.active = null;
  }
  start(enemyId, playerStats) {
    const tpl = this.enemies[enemyId];
    this.active = {
      enemyId,
      enemy: { ...tpl, hp: tpl.hp, status: {} },
      phase: 1,
      menuIndex: 0,
      subIndex: 0,
      mode: 'menu',
      turn: playerStats.spd >= tpl.spd ? 'player' : 'enemy',
      log: [`Появился враг: ${tpl.name}!`]
    };
  }
  input(input, player, stats) {
    const b = this.active;
    if (!b || b.turn !== 'player') return null;
    if (input.wasPressed('up')) this.move(-1);
    if (input.wasPressed('down')) this.move(1);
    if (input.wasPressed('escape')) b.mode = 'menu';
    if (input.wasPressed('interact')) return this.confirm(player, stats);
    return null;
  }
  move(delta) {
    const b = this.active;
    if (b.mode === 'menu') b.menuIndex = (b.menuIndex + delta + menu.length) % menu.length;
    if (b.mode === 'skill') b.subIndex = (b.subIndex + delta + skills.length) % skills.length;
  }
  confirm(player, stats) {
    const b = this.active;
    if (b.mode === 'menu') {
      const m = menu[b.menuIndex];
      if (m === 'Attack') return this.playerAttack(player, stats);
      if (m === 'Skill') { b.mode = 'skill'; b.subIndex = 0; return null; }
      if (m === 'Item') return this.useItem(player, stats);
      if (m === 'Flee') {
        if (chance(0.35)) return { end: 'flee', log: 'Вы сбежали!' };
        b.log.push('Не удалось сбежать!');
        return this.enemyTurn(player, stats);
      }
    }
    if (b.mode === 'skill') return this.castSkill(skills[b.subIndex], player, stats);
    return null;
  }

  playerAttack(player, stats) {
    const b = this.active;
    const dmg = Math.max(1, stats.atk - b.enemy.def + (Math.random() * 4 | 0));
    b.enemy.hp -= dmg;
    b.log.push(`Вы нанесли ${dmg} урона.`);
    return this.afterPlayerAction(player, stats);
  }
  castSkill(skill, player, stats) {
    const b = this.active;
    const mpCost = { Spark: 4, Roots: 5, Heal: 6 }[skill];
    if (player.mp < mpCost) { b.log.push('Недостаточно маны!'); return null; }
    player.mp -= mpCost;
    if (skill === 'Spark') {
      let dmg = 8 + stats.atk + ((this.items[player.equipment.charm] && this.items[player.equipment.charm].id === 'SparkCharm') ? 4 : 0);
      b.enemy.hp -= dmg;
      if (chance(0.3)) b.enemy.status.burn = 2;
      b.log.push(`Spark: ${dmg} урона.`);
    }
    if (skill === 'Roots') {
      b.enemy.status.slow = 2;
      b.log.push('Roots замедляет врага.');
    }
    if (skill === 'Heal') {
      const heal = 20 + (Math.random() * 16 | 0);
      player.hp = clamp(player.hp + heal, 0, stats.maxHp);
      b.log.push(`Вы исцелились на ${heal}.`);
    }
    b.mode = 'menu';
    return this.afterPlayerAction(player, stats);
  }
  useItem(player, stats) {
    const b = this.active;
    if (removeItem(player.inventory, 'SmallPotion', 1)) {
      player.hp = clamp(player.hp + 25, 0, stats.maxHp);
      b.log.push('Использовано SmallPotion (+25 HP).');
      return this.afterPlayerAction(player, stats);
    }
    b.log.push('Нет подходящих предметов.');
    return null;
  }
  afterPlayerAction(player, stats) {
    const b = this.active;
    if (b.enemy.hp <= 0) return this.win(player);
    return this.enemyTurn(player, stats);
  }
  enemyTurn(player, stats) {
    const b = this.active;
    b.turn = 'enemy';
    if (b.enemyId === 'HeartOfMist' && b.phase === 1 && b.enemy.hp <= this.enemies.HeartOfMist.hp / 2) {
      b.phase = 2;
      b.enemy.atk += 3;
      b.log.push('Сердце Тумана усиливается!');
    }
    if (b.enemy.status.burn) { b.enemy.hp -= 4; b.enemy.status.burn -= 1; }
    if (b.enemy.hp <= 0) return this.win(player);
    if (b.enemyId === 'HeartOfMist' && b.phase === 2 && chance(0.25)) b.log.push('Сердце Тумана призывает слизь из мрака!');
    const blind = player.status.blind ? 0.25 : 0;
    const miss = chance(blind);
    if (miss) b.log.push(`${b.enemy.name} промахивается.`);
    else {
      const dmg = Math.max(1, b.enemy.atk - stats.def + (Math.random() * 3 | 0));
      player.hp -= dmg;
      b.log.push(`${b.enemy.name} наносит ${dmg} урона.`);
      if (b.enemyId === 'PossessedRaven' && chance(0.3)) player.status.blind = 2;
    }
    if (player.hp <= 0) return { end: 'lose', log: 'Вы пали в бою...' };
    b.turn = 'player';
    return null;
  }
  tickStatuses(player) {
    for (const k of Object.keys(player.status)) {
      player.status[k] -= 1;
      if (player.status[k] <= 0) delete player.status[k];
    }
  }
  win(player) {
    const b = this.active;
    const loot = b.enemy.loot || [];
    loot.forEach((entry) => { if (chance(entry.chance)) addItem(player.inventory, entry.id, 1); });
    return { end: 'win', enemyId: b.enemyId, xp: b.enemy.xp || 0, log: `${b.enemy.name} повержен!` };
  }
  draw(r, player, stats) {
    const b = this.active;
    r.clear('#140d1f');
    r.panel(8, 8, 304, 72, `Бой: ${b.enemy.name}`);
    r.text(`HP ${player.hp}/${stats.maxHp} MP ${player.mp}/${stats.maxMp}`, 14, 24);
    r.text(`Враг HP ${Math.max(0, b.enemy.hp)}`, 14, 34);
    r.text(`Ход: ${b.turn === 'player' ? 'Игрок' : 'Враг'}`, 14, 44);
    r.panel(8, 86, 130, 86, b.mode === 'skill' ? 'Навыки' : 'Меню');
    const arr = b.mode === 'skill' ? skills : menu;
    arr.forEach((m, i) => r.text(`${i === (b.mode === 'skill' ? b.subIndex : b.menuIndex) ? '>' : ' '} ${m}`, 14, 100 + i * 10));
    r.panel(144, 86, 168, 86, 'Лог');
    b.log.slice(-6).forEach((line, i) => r.text(line.slice(0, 30), 150, 100 + i * 10));
  }
}
