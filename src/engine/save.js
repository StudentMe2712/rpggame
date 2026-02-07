const KEY = 'moonshard-save-v1';

export function loadSave() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    console.warn('Save corrupted, starting new game', e);
    localStorage.removeItem(KEY);
    return null;
  }
}

export function writeSave(payload) {
  localStorage.setItem(KEY, JSON.stringify(payload));
}
