export function addItem(inv, id, count = 1) {
  inv[id] = (inv[id] || 0) + count;
}
export function removeItem(inv, id, count = 1) {
  if (!inv[id] || inv[id] < count) return false;
  inv[id] -= count;
  if (inv[id] <= 0) delete inv[id];
  return true;
}
