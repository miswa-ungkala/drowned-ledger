// The vault map: 12 floors, 3 rooms per floor (1 boss room at the bottom),
// edges to the nearest rooms below. Room kinds are dealt by floor band so
// every run offers the same shape of choices in a different order:
// fights to grow, elites for relics, rests to heal/upgrade, a shop,
// events, and one treasure room — then the First Archivist.

export const NODE_META = {
  battle: { glyph: "⚔", label: "Battle", color: "#ff7a3c" },
  elite: { glyph: "♛", label: "Elite · relic", color: "#ffd166" },
  rest: { glyph: "☾", label: "Rest / Upgrade", color: "#7ed957" },
  shop: { glyph: "◈", label: "Shop", color: "#4cc9f0" },
  event: { glyph: "?", label: "Unknown", color: "#c3a6ff" },
  treasure: { glyph: "✦", label: "Treasure", color: "#ffe66d" },
  boss: { glyph: "☠", label: "THE FIRST ARCHIVIST", color: "#ff4d6d" },
};

export const FLOORS = 12;

function kindFor(rng, floor, col) {
  if (floor === FLOORS) return "boss";
  if (floor === 1) return "battle";
  if (floor === 11) return col === 1 ? "rest" : rng() < 0.5 ? "battle" : "event";
  if (floor === 6 && col === 1) return "treasure";
  const roll = rng();
  if (floor >= 4 && roll < 0.16) return "elite";
  if (roll < 0.30) return "event";
  if (roll < 0.42) return "rest";
  if (roll < 0.54) return "shop";
  return "battle";
}

export function generateMap(rng) {
  const floors = [];
  for (let f = 1; f <= FLOORS; f++) {
    const cols = f === FLOORS ? [1] : [0, 1, 2];
    floors.push(cols.map((col) => ({
      floor: f, col, kind: kindFor(rng, f, col), done: false, next: [],
    })));
  }
  // Guarantee at least one shop and one elite in the middle band.
  const mid = floors.slice(3, 9).flat();
  if (!mid.some((n) => n.kind === "shop")) mid[rng.int(mid.length)].kind = "shop";
  if (!mid.some((n) => n.kind === "elite")) mid[rng.int(mid.length)].kind = "elite";
  for (let f = 0; f < FLOORS - 1; f++) {
    for (const node of floors[f]) {
      const below = floors[f + 1];
      const near = below.filter((b) => Math.abs(b.col - node.col) <= 1);
      node.next = near.map((b) => b.col);
      if (near.length > 1 && rng() < 0.35) node.next = [rng.pick(near).col];
    }
    // Every room below must be reachable from somewhere.
    for (const b of floors[f + 1]) {
      if (!floors[f].some((n) => n.next.includes(b.col))) {
        const from = floors[f].reduce((a, n) =>
          Math.abs(n.col - b.col) < Math.abs(a.col - b.col) ? n : a);
        from.next.push(b.col);
      }
    }
  }
  return floors;
}

/** Rooms the player may enter now: floor 1 at start, else edges from here. */
export function reachableNodes(run) {
  if (!run.node) return run.map[0];
  return run.node.next
    .map((col) => run.map[run.node.floor].find((n) => n.col === col))
    .filter(Boolean);
}
