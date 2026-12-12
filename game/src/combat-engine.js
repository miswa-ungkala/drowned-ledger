// Combat: energy, hand, draw/discard/exhaust piles, block, Poison /
// Vulnerable / Weak / Strength, enemy intents, potions — and the twist:
// THE VAULT READS YOU. Every card you play is tallied by ink. Once one ink
// reaches 3 plays in a combat, every enemy Wards against it (that ink's
// damage is halved) and their attacks switch to the counter-ink. Playing
// all three inks in one turn fires the TRINITY combo instead: +1 Energy,
// draw 1. Specialising is power; specialising forever is a trap.

import { cardDef, BEATS } from "./cards-catalog.js";
import { spawnEnemy } from "./enemies-and-intents.js";
import { relicSum } from "./relics-and-potions.js";

export function startCombat(run, enemyIds) {
  const floor = run.node ? run.node.floor : 1;
  const c = {
    enemies: enemyIds.map((id) => spawnEnemy(run.rng, id, floor)),
    drawPile: run.rng.shuffle(run.deck.map((d) => ({ ...d }))),
    hand: [], discard: [], exhaust: [],
    energy: 3, maxEnergy: 3, turn: 1,
    block: relicSum(run.relics, "combatBlock"),
    str: relicSum(run.relics, "combatStr"), vuln: 0, weak: 0,
    reads: { ember: 0, thorn: 0, tide: 0 },
    turnInks: new Set(), trinityFired: false, firstAttackUsed: false,
    target: 0, log: [], floaters: [], over: null,
  };
  run.combat = c;
  log(run, `Floor ${floor}: ${c.enemies.map((e) => e.name).join(" + ")} rise from the flood.`);
  drawCards(run, 5 + relicSum(run.relics, "firstDraw"));
  c.energy += relicSum(run.relics, "firstEnergy");
  return c;
}

export function log(run, line) {
  const c = run.combat;
  if (c) { c.log.push(line); if (c.log.length > 30) c.log.shift(); }
}

export function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = run.rng.shuffle(c.discard);
      c.discard = [];
      log(run, "Discard shuffled back into the deck.");
    }
    if (c.hand.length >= 10) return;
    c.hand.push(c.drawPile.pop());
  }
}

/** The ink enemies currently ward against, or null before they have read you. */
export function wardInk(c) {
  const top = Object.entries(c.reads).sort((a, b) => b[1] - a[1])[0];
  return top[1] >= 3 ? top[0] : null;
}

/** The ink that beats the warded ink — what enemy attacks switch to. */
export function counterInk(c) {
  const w = wardInk(c);
  return w ? Object.keys(BEATS).find((k) => BEATS[k] === w) : null;
}

/** Exact damage one hit of an enemy intent will deal right now. */
export function intentDamage(run, enemy) {
  const move = enemy.moves[enemy.moveIdx];
  if (move.kind !== "attack") return 0;
  let dmg = move.val + enemy.str;
  if (enemy.weak > 0) dmg = Math.floor(dmg * 0.75);
  if (run.combat.vuln > 0) dmg = Math.floor(dmg * 1.5);
  return Math.max(0, dmg);
}

export function intentText(run, enemy) {
  const move = enemy.moves[enemy.moveIdx];
  const counter = counterInk(run.combat);
  const ink = counter && move.kind === "attack" ? counter : enemy.el;
  if (move.kind === "attack")
    return { glyph: "⚔", ink, label: `${move.name} — ${intentDamage(run, enemy)}${move.hits > 1 ? `×${move.hits}` : ""}` };
  if (move.kind === "block") return { glyph: "🛡", ink, label: `${move.name} — +${move.val} Block` };
  if (move.kind === "buff") return { glyph: "↑", ink, label: `${move.name} — +${move.str} Strength` };
  return { glyph: "☣", ink, label: `${move.name} — Weak ${move.weak || 0}${move.vuln ? `, Vuln ${move.vuln}` : ""}` };
}

function damageEnemy(run, enemy, raw, ink) {
  const c = run.combat;
  let dmg = raw;
  if (ink && wardInk(c) === ink) dmg = Math.floor(dmg / 2);
  if (enemy.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(enemy.block, dmg);
  enemy.block -= blocked;
  const dealt = dmg - blocked;
  enemy.hp -= dealt;
  enemy.flash = 1;
  run.stats.damage += dealt;
  c.floaters.push({ text: blocked && !dealt ? `-${blocked} blocked` : `-${dealt}`, enemy, t: 0 });
  if (enemy.hp <= 0 && !enemy.counted) {
    enemy.counted = true;
    run.stats.kills++;
    const heal = relicSum(run.relics, "onKillHeal");
    if (heal) { run.hp = Math.min(run.maxHp, run.hp + heal); log(run, `Grave Ledger: +${heal} HP.`); }
    log(run, `${enemy.name} dissolves into ink.`);
  }
  return dealt;
}

function applyStatuses(run, enemy, def) {
  const poisonBonus = relicSum(run.relics, "poisonBonus");
  if (def.poison) enemy.poison += def.poison + poisonBonus;
  if (def.vuln) enemy.vuln += def.vuln;
  if (def.weak) enemy.weak += def.weak;
}

export function canPlay(run, handIdx) {
  const c = run.combat;
  return c && !c.over && c.hand[handIdx] && cardDef(c.hand[handIdx]).cost <= c.energy;
}

export function playCard(run, handIdx, targetIdx = null) {
  const c = run.combat;
  if (!canPlay(run, handIdx)) return false;
  const entry = c.hand[handIdx];
  const def = cardDef(entry);
  const alive = c.enemies.filter((e) => e.hp > 0);
  let target = targetIdx != null ? c.enemies[targetIdx] : c.enemies[c.target];
  if (!target || target.hp <= 0) target = alive[0];
  c.energy -= def.cost;
  c.hand.splice(handIdx, 1);
  run.stats.cardsPlayed++;
  c.reads[def.el]++;
  c.turnInks.add(def.el);
  const ward = wardInk(c);
  log(run, `You play ${def.name} (${def.el})${ward === def.el ? " — WARDED, halved!" : ""}.`);

  if (def.dmg) {
    let bonus = c.str;
    if (def.type === "attack" && !c.firstAttackUsed) {
      bonus += relicSum(run.relics, "firstAttack");
      c.firstAttackUsed = true;
    }
    const hits = def.hits || 1;
    for (let h = 0; h < hits; h++) {
      if (def.aoe) {
        for (const e of alive) if (e.hp > 0) damageEnemy(run, e, def.dmg + bonus, def.el);
      } else if (target && target.hp > 0) {
        damageEnemy(run, target, def.dmg + bonus, def.el);
      }
    }
  }
  if (def.aoe || def.poisonAll) {
    for (const e of alive) {
      if (def.poisonAll) e.poison += def.poisonAll + relicSum(run.relics, "poisonBonus");
      if (def.aoe) applyStatuses(run, e, { vuln: def.vuln, weak: def.weak });
    }
  } else if (target) applyStatuses(run, target, def);
  if (def.block) c.block += def.block;
  if (def.str) c.str += def.str;
  if (def.heal) run.hp = Math.min(run.maxHp, run.hp + def.heal);
  if (def.selfDmg) run.hp -= def.selfDmg;
  if (def.energy) c.energy += def.energy;
  if (def.draw) drawCards(run, def.draw);

  if (c.turnInks.size === 3 && !c.trinityFired) {
    c.trinityFired = true;
    run.stats.trinities++;
    c.energy += 1;
    drawCards(run, 1 + relicSum(run.relics, "trinityDraw"));
    const heal = relicSum(run.relics, "trinityHeal");
    if (heal) run.hp = Math.min(run.maxHp, run.hp + heal);
    c.floaters.push({ text: "TRINITY! +1 Energy, draw", enemy: null, t: 0 });
    log(run, `TRINITY — all three inks in one turn: +1 Energy, draw ${1 + relicSum(run.relics, "trinityDraw")}.`);
  }
  const newWard = wardInk(c);
  if (newWard && newWard !== ward)
    log(run, `They have READ you: Ward vs ${newWard} — ${counterInk(c)} attacks incoming.`);
  (def.exhaust ? c.exhaust : c.discard).push(entry);
  checkCombatEnd(run);
  return true;
}

export function usePotion(run, potionIdx) {
  const c = run.combat;
  const id = run.potions[potionIdx];
  if (!c || c.over || !id) return false;
  const target = c.enemies[c.target]?.hp > 0 ? c.enemies[c.target] : c.enemies.find((e) => e.hp > 0);
  if (id === "ember-draught" && target) damageEnemy(run, target, 12, null);
  if (id === "thorn-vial" && target) target.poison += 6;
  if (id === "tide-tonic") c.block += 12;
  if (id === "swift-ink") { c.energy += 2; drawCards(run, 1); }
  if (id === "mending-salt") run.hp = Math.min(run.maxHp, run.hp + 10);
  if (id === "glass-eye") for (const e of c.enemies) if (e.hp > 0) { e.weak += 2; e.vuln += 2; }
  run.potions.splice(potionIdx, 1);
  run.stats.potionsUsed++;
  log(run, `Potion used: ${id.replace(/-/g, " ")}.`);
  checkCombatEnd(run);
  return true;
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand);
  c.hand = [];
  for (const enemy of c.enemies) {
    if (enemy.hp <= 0) continue;
    if (enemy.poison > 0) {
      enemy.hp -= enemy.poison;
      c.floaters.push({ text: `☣ -${enemy.poison}`, enemy, t: 0 });
      log(run, `Poison ticks on ${enemy.name}: -${enemy.poison} HP.`);
      enemy.poison = Math.max(0, enemy.poison - 1);
      if (enemy.hp <= 0) { damageEnemy(run, enemy, 0, null); continue; }
    }
    enemy.block = 0;
    const move = enemy.moves[enemy.moveIdx];
    if (move.kind === "attack") {
      const per = intentDamage(run, enemy);
      for (let h = 0; h < (move.hits || 1); h++) {
        const blocked = Math.min(c.block, per);
        c.block -= blocked;
        const dealt = per - blocked;
        run.hp -= dealt;
        run.stats.damageTaken += dealt;
        c.floaters.push({ text: dealt ? `-${dealt}` : "blocked", enemy: null, t: 0 });
      }
      log(run, `${enemy.name} uses ${move.name}: ${per}${move.hits > 1 ? `×${move.hits}` : ""} incoming.`);
      if (move.vuln) c.vuln += move.vuln;
    } else if (move.kind === "block") {
      enemy.block += move.val;
      log(run, `${enemy.name} uses ${move.name}: +${move.val} Block.`);
    } else if (move.kind === "buff") {
      enemy.str += move.str;
      log(run, `${enemy.name} uses ${move.name}: +${move.str} Strength.`);
    } else {
      if (move.weak) c.weak += move.weak;
      if (move.vuln) c.vuln += move.vuln;
      log(run, `${enemy.name} uses ${move.name} on you.`);
    }
    enemy.moveIdx = (enemy.moveIdx + 1) % enemy.moves.length;
    if (enemy.vuln > 0) enemy.vuln--;
    if (enemy.weak > 0) enemy.weak--;
    if (run.hp <= 0) { c.over = "lose"; return; }
  }
  if (c.vuln > 0) c.vuln--;
  if (c.weak > 0) c.weak--;
  c.block = 0;
  c.turn++;
  run.stats.turns++;
  c.energy = c.maxEnergy;
  c.turnInks = new Set();
  c.trinityFired = false;
  drawCards(run, 5);
  checkCombatEnd(run);
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return;
  if (run.hp <= 0) { run.hp = 0; c.over = "lose"; }
  else if (c.enemies.every((e) => e.hp <= 0)) c.over = "win";
}

/** Total intent damage aimed at the player this turn (for HUD + autopilot). */
export function incomingDamage(run) {
  return run.combat.enemies
    .filter((e) => e.hp > 0)
    .reduce((s, e) => s + intentDamage(run, e) * (e.moves[e.moveIdx].hits || 1), 0);
}
