// The 36 cards of The Drowned Ledger. Every card belongs to one of three
// inks — Ember, Thorn, Tide — and the wheel Ember > Thorn > Tide > Ember
// decides what the drowned clerks ward against once they have read you.
// Fields are read by combat-engine.js: dmg/hits/block/draw/energy/poison/
// vuln/weak/str/heal/aoe/exhaust. `plus` is what the upgraded (+) copy gains.

export const ELEMENTS = ["ember", "thorn", "tide"];
export const BEATS = { ember: "thorn", thorn: "tide", tide: "ember" };
export const ELEMENT_COLOR = { ember: "#ff7a3c", thorn: "#7ed957", tide: "#4cc9f0" };
export const ELEMENT_GLYPH = { ember: "▲", thorn: "✿", tide: "≈" };

export const CARDS = [
  // --- starter deck pieces (also in the reward pool at common) ---
  { id: "ink-strike", name: "Ink Strike", cost: 1, type: "attack", el: "ember", rarity: "starter", dmg: 6, text: "Deal 6 damage.", plus: { dmg: 9 } },
  { id: "margin-note", name: "Margin Note", cost: 1, type: "skill", el: "tide", rarity: "starter", block: 5, text: "Gain 5 Block.", plus: { block: 8 } },
  { id: "thorn-quill", name: "Thorn Quill", cost: 1, type: "attack", el: "thorn", rarity: "starter", dmg: 4, poison: 2, text: "Deal 4. Apply 2 Poison.", plus: { dmg: 6, poison: 3 } },
  { id: "blot", name: "Blot", cost: 0, type: "skill", el: "tide", rarity: "starter", draw: 1, text: "Draw 1 card.", plus: { draw: 2 } },
  // --- ember: burst, multi-hit, self-harm for power ---
  { id: "cinder-lash", name: "Cinder Lash", cost: 1, type: "attack", el: "ember", rarity: "common", dmg: 4, hits: 2, text: "Deal 4 damage twice.", plus: { dmg: 5 } },
  { id: "sealed-wax", name: "Sealed Wax", cost: 1, type: "skill", el: "ember", rarity: "common", block: 7, text: "Gain 7 Block.", plus: { block: 10 } },
  { id: "pyre-page", name: "Pyre Page", cost: 2, type: "attack", el: "ember", rarity: "common", dmg: 13, text: "Deal 13 damage.", plus: { dmg: 17 } },
  { id: "hot-margin", name: "Hot Margin", cost: 0, type: "attack", el: "ember", rarity: "common", dmg: 3, draw: 1, exhaust: true, text: "Deal 3. Draw 1. Exhaust.", plus: { dmg: 5 } },
  { id: "brand-the-ledger", name: "Brand the Ledger", cost: 1, type: "power", el: "ember", rarity: "uncommon", str: 2, text: "Gain 2 Strength.", plus: { str: 3 } },
  { id: "furnace-index", name: "Furnace Index", cost: 2, type: "attack", el: "ember", rarity: "uncommon", dmg: 7, aoe: true, text: "Deal 7 to ALL enemies.", plus: { dmg: 10 } },
  { id: "blood-ink", name: "Blood Ink", cost: 0, type: "skill", el: "ember", rarity: "uncommon", energy: 2, selfDmg: 3, exhaust: true, text: "Lose 3 HP. Gain 2 Energy. Exhaust.", plus: { energy: 3 } },
  { id: "ashfall-verdict", name: "Ashfall Verdict", cost: 3, type: "attack", el: "ember", rarity: "rare", dmg: 24, vuln: 2, text: "Deal 24. Apply 2 Vulnerable.", plus: { dmg: 32 } },
  { id: "kindled-heart", name: "Kindled Heart", cost: 1, type: "power", el: "ember", rarity: "rare", str: 1, energy: 1, text: "Gain 1 Strength and 1 Energy.", plus: { str: 2 } },
  // --- thorn: poison, weak, growing damage ---
  { id: "briar-script", name: "Briar Script", cost: 1, type: "attack", el: "thorn", rarity: "common", dmg: 5, weak: 1, text: "Deal 5. Apply 1 Weak.", plus: { dmg: 7, weak: 2 } },
  { id: "rootbinding", name: "Rootbinding", cost: 1, type: "skill", el: "thorn", rarity: "common", block: 6, poison: 2, text: "Gain 6 Block. Apply 2 Poison.", plus: { block: 9, poison: 3 } },
  { id: "spore-margin", name: "Spore Margin", cost: 1, type: "skill", el: "thorn", rarity: "common", poison: 5, text: "Apply 5 Poison.", plus: { poison: 8 } },
  { id: "hedge-wall", name: "Hedge Wall", cost: 2, type: "skill", el: "thorn", rarity: "common", block: 13, text: "Gain 13 Block.", plus: { block: 17 } },
  { id: "venom-annotation", name: "Venom Annotation", cost: 1, type: "power", el: "thorn", rarity: "uncommon", poisonAll: 3, text: "Apply 3 Poison to ALL enemies.", plus: { poisonAll: 5 } },
  { id: "strangling-vine", name: "Strangling Vine", cost: 2, type: "attack", el: "thorn", rarity: "uncommon", dmg: 9, weak: 2, text: "Deal 9. Apply 2 Weak.", plus: { dmg: 12 } },
  { id: "seed-of-ruin", name: "Seed of Ruin", cost: 1, type: "skill", el: "thorn", rarity: "uncommon", poison: 3, draw: 1, text: "Apply 3 Poison. Draw 1.", plus: { poison: 5 } },
  { id: "the-overgrowth", name: "The Overgrowth", cost: 2, type: "power", el: "thorn", rarity: "rare", str: 2, heal: 4, text: "Gain 2 Strength. Heal 4.", plus: { str: 3, heal: 6 } },
  { id: "thorn-cathedral", name: "Thorn Cathedral", cost: 3, type: "attack", el: "thorn", rarity: "rare", dmg: 8, hits: 3, text: "Deal 8 damage 3 times.", plus: { dmg: 11 } },
  // --- tide: block, draw, vulnerable, energy ---
  { id: "undercurrent", name: "Undercurrent", cost: 1, type: "attack", el: "tide", rarity: "common", dmg: 6, vuln: 1, text: "Deal 6. Apply 1 Vulnerable.", plus: { dmg: 8, vuln: 2 } },
  { id: "tidal-shelf", name: "Tidal Shelf", cost: 1, type: "skill", el: "tide", rarity: "common", block: 5, draw: 1, text: "Gain 5 Block. Draw 1.", plus: { block: 8 } },
  { id: "sluice-gate", name: "Sluice Gate", cost: 2, type: "skill", el: "tide", rarity: "common", block: 11, energy: 1, text: "Gain 11 Block and 1 Energy.", plus: { block: 15 } },
  { id: "drown-the-page", name: "Drown the Page", cost: 2, type: "attack", el: "tide", rarity: "uncommon", dmg: 10, draw: 1, text: "Deal 10. Draw 1.", plus: { dmg: 14 } },
  { id: "cold-current", name: "Cold Current", cost: 1, type: "skill", el: "tide", rarity: "uncommon", weak: 2, vuln: 1, text: "Apply 2 Weak and 1 Vulnerable.", plus: { weak: 3 } },
  { id: "archive-flood", name: "Archive Flood", cost: 2, type: "attack", el: "tide", rarity: "uncommon", dmg: 6, aoe: true, vuln: 1, text: "Deal 6 to ALL. Apply 1 Vulnerable to ALL.", plus: { dmg: 9 } },
  { id: "second-reading", name: "Second Reading", cost: 1, type: "skill", el: "tide", rarity: "uncommon", draw: 2, exhaust: true, text: "Draw 2 cards. Exhaust.", plus: { draw: 3 } },
  { id: "the-long-ebb", name: "The Long Ebb", cost: 2, type: "power", el: "tide", rarity: "rare", block: 10, draw: 2, text: "Gain 10 Block. Draw 2.", plus: { block: 14, draw: 3 } },
  { id: "leviathan-ink", name: "Leviathan Ink", cost: 3, type: "attack", el: "tide", rarity: "rare", dmg: 20, draw: 2, text: "Deal 20. Draw 2.", plus: { dmg: 27 } },
  // --- colourless-feeling staples, filed under the ink they smell of ---
  { id: "redacted", name: "Redacted", cost: 1, type: "skill", el: "ember", rarity: "uncommon", block: 4, weak: 1, draw: 1, text: "Gain 4 Block. Apply 1 Weak. Draw 1.", plus: { block: 7 } },
  { id: "footnote-dagger", name: "Footnote Dagger", cost: 0, type: "attack", el: "thorn", rarity: "uncommon", dmg: 4, text: "Deal 4 damage.", plus: { dmg: 7 } },
  { id: "watermark", name: "Watermark", cost: 0, type: "skill", el: "tide", rarity: "rare", energy: 1, draw: 1, exhaust: true, text: "Gain 1 Energy. Draw 1. Exhaust.", plus: { energy: 2 } },
  { id: "final-entry", name: "Final Entry", cost: 2, type: "attack", el: "ember", rarity: "rare", dmg: 16, exhaust: true, text: "Deal 16 damage. Exhaust.", plus: { dmg: 22 } },
];

export const CARD_BY_ID = Object.fromEntries(CARDS.map((c) => [c.id, c]));

/** A deck entry: { id, up } — up means the upgraded (+) copy. */
export function cardDef(entry) {
  const base = CARD_BY_ID[entry.id];
  if (!entry.up || !base.plus) return base;
  return { ...base, ...base.plus, name: base.name + "+", text: upgradedText(base) };
}

function upgradedText(base) {
  const p = { ...base, ...base.plus };
  const bits = [];
  if (p.dmg) bits.push(`Deal ${p.dmg}${p.hits > 1 ? ` ×${p.hits}` : ""}${p.aoe ? " to ALL" : ""}.`);
  if (p.block) bits.push(`Gain ${p.block} Block.`);
  if (p.poison) bits.push(`Apply ${p.poison} Poison.`);
  if (p.poisonAll) bits.push(`Apply ${p.poisonAll} Poison to ALL.`);
  if (p.vuln) bits.push(`Apply ${p.vuln} Vulnerable${p.aoe ? " to ALL" : ""}.`);
  if (p.weak) bits.push(`Apply ${p.weak} Weak.`);
  if (p.str) bits.push(`Gain ${p.str} Strength.`);
  if (p.heal) bits.push(`Heal ${p.heal}.`);
  if (p.energy) bits.push(`Gain ${p.energy} Energy.`);
  if (p.draw) bits.push(`Draw ${p.draw}.`);
  if (p.selfDmg) bits.push(`Lose ${p.selfDmg} HP.`);
  if (p.exhaust) bits.push("Exhaust.");
  return bits.join(" ");
}

/** The 12-card starter deck: 5 Ember strikes, 4 Tide guards, 2 Thorn, 1 Blot. */
export function starterDeck() {
  return [
    ...Array(5).fill("ink-strike"),
    ...Array(4).fill("margin-note"),
    ...Array(2).fill("thorn-quill"),
    "blot",
  ].map((id) => ({ id, up: false }));
}

/** Reward pool weighted by rarity; floor nudges rare odds up late in the run. */
export function rollRewardCards(rng, floor, count = 3) {
  const pool = CARDS.filter((c) => c.rarity !== "starter");
  const weight = (c) =>
    c.rarity === "common" ? 60 : c.rarity === "uncommon" ? 32 : 8 + floor;
  const picks = [];
  const seen = new Set();
  while (picks.length < count) {
    let total = pool.reduce((s, c) => s + weight(c), 0);
    let roll = rng() * total;
    for (const c of pool) {
      roll -= weight(c);
      if (roll <= 0) {
        if (!seen.has(c.id)) { seen.add(c.id); picks.push({ id: c.id, up: false }); }
        break;
      }
    }
  }
  return picks;
}
