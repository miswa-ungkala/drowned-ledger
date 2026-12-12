// 12 relics and 6 potions. Relic hooks are checked by name in the engine:
// combatStart (block/energy/draw/str), onTrinity, onKill, onRest, shopPrice,
// poisonBonus, firstAttackBonus. Potions are one-shot buttons in combat.

export const RELICS = [
  { id: "brass-bookmark", name: "Brass Bookmark", glyph: "⚑", text: "Start each combat with 6 Block.", combatBlock: 6 },
  { id: "drowned-compass", name: "Drowned Compass", glyph: "✦", text: "Draw +1 card on turn 1 of each combat.", firstDraw: 1 },
  { id: "ember-seal", name: "Ember Seal", glyph: "▲", text: "Your first Attack each combat deals +4.", firstAttack: 4 },
  { id: "thorn-crown", name: "Thorn Crown", glyph: "♛", text: "Poison you apply is +1.", poisonBonus: 1 },
  { id: "tide-lantern", name: "Tide Lantern", glyph: "☼", text: "Trinity combo also heals 3 HP.", trinityHeal: 3 },
  { id: "archivists-key", name: "Archivist's Key", glyph: "⚷", text: "Shop prices are 25% lower.", shopDiscount: 0.25 },
  { id: "iron-ribbon", name: "Iron Ribbon", glyph: "∞", text: "Gain 1 Strength at combat start.", combatStr: 1 },
  { id: "vellum-heart", name: "Vellum Heart", glyph: "♥", text: "Max HP +12. Heal 12 now.", maxHp: 12 },
  { id: "inkwell", name: "Bottomless Inkwell", glyph: "●", text: "+1 Energy on turn 1 of each combat.", firstEnergy: 1 },
  { id: "grave-ledger", name: "Grave Ledger", glyph: "☰", text: "Heal 3 HP whenever an enemy dies.", onKillHeal: 3 },
  { id: "quiet-bell", name: "Quiet Bell", glyph: "♪", text: "Resting heals +10 extra HP.", restBonus: 10 },
  { id: "three-ink-ring", name: "Three-Ink Ring", glyph: "◎", text: "Trinity combo draws +1 extra card.", trinityDraw: 1 },
];

export const POTIONS = [
  { id: "ember-draught", name: "Ember Draught", glyph: "▲", color: "#ff7a3c", text: "Deal 12 damage to the target." },
  { id: "thorn-vial", name: "Thorn Vial", glyph: "✿", color: "#7ed957", text: "Apply 6 Poison to the target." },
  { id: "tide-tonic", name: "Tide Tonic", glyph: "≈", color: "#4cc9f0", text: "Gain 12 Block." },
  { id: "swift-ink", name: "Swift Ink", glyph: "»", color: "#ffd166", text: "Gain 2 Energy. Draw 1." },
  { id: "mending-salt", name: "Mending Salt", glyph: "✚", color: "#f4a7c3", text: "Heal 10 HP." },
  { id: "glass-eye", name: "Glass Eye", glyph: "◉", color: "#c3a6ff", text: "Apply 2 Weak + 2 Vulnerable to ALL." },
];

export const RELIC_BY_ID = Object.fromEntries(RELICS.map((r) => [r.id, r]));
export const POTION_BY_ID = Object.fromEntries(POTIONS.map((p) => [p.id, p]));

export function rollRelic(rng, owned) {
  const left = RELICS.filter((r) => !owned.includes(r.id));
  if (!left.length) return null;
  return left[Math.floor(rng() * left.length)].id;
}

export function rollPotion(rng) {
  return POTIONS[Math.floor(rng() * POTIONS.length)].id;
}

/** Sum one numeric hook across owned relics. */
export function relicSum(owned, key) {
  return owned.reduce((s, id) => s + (RELIC_BY_ID[id]?.[key] || 0), 0);
}
