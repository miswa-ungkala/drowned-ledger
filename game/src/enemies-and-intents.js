// The drowned staff of the vault. Each enemy cycles a move pattern; the
// intent shown above its head is the exact next move (kind + number), so
// every turn is a planning problem, never a surprise. `shape` picks the
// silhouette render-combat.js draws; `el` is the ink it fights with, and
// the read-you system can switch its attacks to the counter-ink.

export const ENEMIES = {
  "soggy-clerk": {
    name: "Soggy Clerk", shape: "clerk", el: "tide", hp: [26, 32],
    moves: [
      { kind: "attack", val: 7, name: "Stamp" },
      { kind: "attack", val: 9, name: "File Slam" },
      { kind: "block", val: 8, name: "Paper Shield" },
    ],
  },
  "ink-moth": {
    name: "Ink Moth", shape: "moth", el: "thorn", hp: [20, 25],
    moves: [
      { kind: "attack", val: 4, hits: 2, name: "Wing Dust" },
      { kind: "debuff", weak: 1, name: "Dull the Ink" },
      { kind: "attack", val: 8, name: "Bite the Page" },
    ],
  },
  "candle-wraith": {
    name: "Candle Wraith", shape: "wraith", el: "ember", hp: [30, 37],
    moves: [
      { kind: "attack", val: 10, name: "Wax Burn" },
      { kind: "buff", str: 2, name: "Feed the Flame" },
      { kind: "attack", val: 6, hits: 2, name: "Twin Flames" },
    ],
  },
  "shelf-golem": {
    name: "Shelf Golem", shape: "golem", el: "thorn", hp: [38, 46],
    moves: [
      { kind: "block", val: 12, name: "Stack the Shelves" },
      { kind: "attack", val: 13, name: "Avalanche of Books" },
      { kind: "attack", val: 8, name: "Shove" },
    ],
  },
  "drowned-scribe": {
    name: "Drowned Scribe", shape: "scribe", el: "tide", hp: [34, 41],
    moves: [
      { kind: "attack", val: 8, vuln: 1, name: "Rewrite You" },
      { kind: "attack", val: 11, name: "Quill Thrust" },
      { kind: "block", val: 10, name: "Margin Wall" },
    ],
  },
  "mould-knight": {
    name: "Mould Knight", shape: "knight", el: "thorn", hp: [42, 50],
    moves: [
      { kind: "attack", val: 12, name: "Spore Lance" },
      { kind: "block", val: 14, name: "Fungal Aegis" },
      { kind: "attack", val: 5, hits: 3, name: "Triple Thrust" },
    ],
  },
  // --- elites: floor 5-10 treasure guards, relic on kill ---
  "the-binder": {
    name: "The Binder", shape: "binder", el: "ember", hp: [76, 84], elite: true,
    moves: [
      { kind: "attack", val: 14, name: "Bind in Leather" },
      { kind: "buff", str: 2, name: "Tighten the Spine" },
      { kind: "attack", val: 7, hits: 2, name: "Stitch ×2" },
      { kind: "block", val: 16, name: "Iron Cover" },
    ],
  },
  "madame-index": {
    name: "Madame Index", shape: "index", el: "tide", hp: [68, 76], elite: true,
    moves: [
      { kind: "debuff", weak: 2, vuln: 1, name: "Cross-Reference" },
      { kind: "attack", val: 16, name: "Final Citation" },
      { kind: "attack", val: 6, hits: 3, name: "Footnote ×3" },
    ],
  },
  // --- the boss at the bottom of the vault ---
  "first-archivist": {
    name: "THE FIRST ARCHIVIST", shape: "archivist", el: "ember", hp: [152, 152], boss: true,
    moves: [
      { kind: "attack", val: 16, name: "Sentence of Ash" },
      { kind: "debuff", weak: 1, vuln: 2, name: "Read Your Ending" },
      { kind: "attack", val: 8, hits: 3, name: "Three Seals" },
      { kind: "buff", str: 3, name: "Open the Vault" },
      { kind: "attack", val: 22, name: "The Last Page" },
      { kind: "block", val: 20, name: "Close the Book" },
    ],
  },
};

/** Encounter tables by floor band. Returns enemy ids for one room. */
export function rollEncounter(rng, floor, kind) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (kind === "boss") return ["first-archivist"];
  if (kind === "elite") return [pick(["the-binder", "madame-index"]), pick(["ink-moth", "soggy-clerk"])];
  if (floor <= 2) return [pick(["soggy-clerk", "ink-moth"])];
  if (floor <= 4) return [pick(["soggy-clerk", "candle-wraith", "ink-moth"]), pick(["ink-moth", "soggy-clerk"])];
  if (floor <= 7) return [pick(["drowned-scribe", "shelf-golem", "candle-wraith"]), pick(["ink-moth", "soggy-clerk", "candle-wraith"])];
  return [pick(["mould-knight", "shelf-golem", "drowned-scribe"]), pick(["candle-wraith", "drowned-scribe"])];
}

export function spawnEnemy(rng, id, floor) {
  const t = ENEMIES[id];
  const hp = t.hp[0] + Math.floor(rng() * (t.hp[1] - t.hp[0] + 1)) + Math.floor(floor / 4);
  return {
    id, name: t.name, shape: t.shape, el: t.el, elite: !!t.elite, boss: !!t.boss,
    hp, maxHp: hp, block: 0, poison: 0, vuln: 0, weak: 0, str: 0,
    moveIdx: Math.floor(rng() * t.moves.length), moves: t.moves,
    ward: null, flash: 0,
  };
}
