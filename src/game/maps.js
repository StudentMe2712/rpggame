export function hydrateMap(raw) {
  return {
    ...raw,
    resources: (raw.resources || []).map((r) => ({ ...r, collected: false })),
    npcs: raw.npcs || [],
    chests: raw.chests || [],
    transitions: raw.transitions || [],
    zones: raw.zones || [],
    interactives: raw.interactives || []
  };
}
