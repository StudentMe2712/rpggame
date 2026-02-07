export function drawHud(r, player, stats, state, mapName) {
  r.panel(6, 6, 156, 34, `${mapName} · ${state}`);
  r.text(`HP ${player.hp}/${stats.maxHp} MP ${player.mp}/${stats.maxMp}`, 12, 20);
  r.text(`Lv ${player.level} XP ${player.xp}`, 12, 30);
}

export function drawDialogue(r, dlg) {
  const node = dlg.currentNode();
  if (!node) return;
  r.panel(8, 118, 304, 54, node.speaker || '...');
  r.text(node.text.slice(0, 50), 14, 136);
  r.text((node.text.slice(50, 100) || ''), 14, 146);
  if (node.choices) {
    node.choices.forEach((ch, i) => r.text(`${i === dlg.choice ? '>' : ' '} ${ch.text}`, 14, 156 + i * 8));
  } else r.text('E: далее', 250, 166);
}

export function drawInventory(r, player, itemsById, sel = 0) {
  const keys = Object.keys(player.inventory);
  r.panel(20, 12, 280, 156, 'Инвентарь');
  keys.forEach((id, i) => {
    const it = itemsById[id];
    r.text(`${i === sel ? '>' : ' '} ${(it && it.name) || id} x${player.inventory[id]}`, 28, 28 + i * 10);
  });
  r.text('E: использовать/экипировать, Esc: закрыть', 28, 162);
}

export function drawQuestLog(r, quests) {
  r.panel(16, 12, 288, 156, 'Журнал квестов');
  quests.forEach((q, i) => r.text(`${q.title} [${q.status}]`, 24, 28 + i * 10));
  r.text('Esc: закрыть', 24, 162);
}

export function drawPause(r) {
  r.panel(96, 60, 128, 52, 'Пауза');
  r.text('Esc: продолжить', 108, 84);
  r.text('Игра автосохраняется', 102, 96);
}
