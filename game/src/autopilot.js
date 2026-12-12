// A greedy autopilot that plays real runs through the real engine. It
// stages the screenshots (mid-run states a player would actually reach)
// and proves in tests that a full descent can be won and lost. Its card
// sense: finish low enemies, block when the intent math says so, spread
// inks to fire Trinity and dodge the Ward, spend potions when desperate.

import { cardDef, BEATS } from "./cards-catalog.js";
import { playCard, endTurn, usePotion, incomingDamage, wardInk } from "./combat-engine.js";
import { enterNode, settleCombat, takeRewardCard, restHeal, restUpgrade, chooseEvent, leaveRoom, buyShopCard, buyShopRelic } from "./run-state.js";
import { reachableNodes } from "./run-map-generator.js";

function cardValue(run, entry) {
  const c = run.combat;
  const def = cardDef(entry);
  let v = (def.dmg || 0) * (def.hits || 1) * (def.aoe ? 1.7 : 1);
  v += (def.poison || 0) * 1.6 + (def.poisonAll || 0) * 3;
  v += (def.block || 0) * (incomingDamage(run) > c.block + 4 ? 1.1 : 0.45);
  v += (def.draw || 0) * 3 + (def.energy || 0) * 4 + (def.str || 0) * 7;
  v += (def.vuln || 0) * 4 + (def.weak || 0) * 3 + (def.heal || 0);
  if (wardInk(c) === def.el && def.dmg) v *= 0.55;
  if (!c.turnInks.has(def.el) && c.turnInks.size === 2) v += 6; // completes Trinity
  if (def.cost === 0) v += 2;
  return v / (def.cost + 0.6);
}

export function autopilotCombatTurn(run) {
  const c = run.combat;
  if (run.hp <= 18 && run.potions.length) usePotion(run, 0);
  let guard = 0;
  while (!c.over && guard++ < 12) {
    let best = -1, bestV = 1.2;
    c.hand.forEach((entry, i) => {
      if (cardDef(entry).cost <= c.energy) {
        const v = cardValue(run, entry);
        if (v > bestV) { bestV = v; best = i; }
      }
    });
    if (best < 0) break;
    const alive = c.enemies.map((e, i) => [e, i]).filter(([e]) => e.hp > 0);
    const target = alive.sort((a, b) => a[0].hp - b[0].hp)[0][1];
    c.target = target;
    if (!playCard(run, best, target)) break;
  }
  if (!c.over) endTurn(run);
}

export function autopilotCombat(run, maxTurns = 40) {
  let turns = 0;
  while (run.combat && !run.combat.over && turns++ < maxTurns) autopilotCombatTurn(run);
  settleCombat(run);
  return run.screen;
}

function rewardValue(entry) {
  const def = cardDef(entry);
  return (def.dmg || 0) * (def.hits || 1) + (def.block || 0) * 0.8 +
    (def.poison || 0) * 1.6 + (def.draw || 0) * 4 + (def.str || 0) * 8 +
    (def.energy || 0) * 5 + (def.rarity === "rare" ? 6 : def.rarity === "uncommon" ? 3 : 0) -
    def.cost * 2;
}

export function autopilotReward(run) {
  const cards = run.reward?.cards || [];
  if (!cards.length) { takeRewardCard(run, null); return; }
  let best = 0;
  cards.forEach((c, i) => { if (rewardValue(c) > rewardValue(cards[best])) best = i; });
  takeRewardCard(run, best);
}

export function autopilotNode(run) {
  const options = reachableNodes(run);
  const want = run.hp < run.maxHp * 0.45
    ? ["rest", "event", "shop", "battle", "treasure", "elite", "boss"]
    : ["elite", "treasure", "battle", "event", "shop", "rest", "boss"];
  const node = options.sort((a, b) => want.indexOf(a.kind) - want.indexOf(b.kind))[0];
  enterNode(run, node);
  return node;
}

/** Play from the map until `stop(run)` is true or the run ends. */
export function autopilotRun(run, stop = () => false, maxSteps = 300) {
  let steps = 0;
  while (steps++ < maxSteps && !stop(run)) {
    if (run.screen === "map") autopilotNode(run);
    else if (run.screen === "combat") autopilotCombat(run);
    else if (run.screen === "reward") autopilotReward(run);
    else if (run.screen === "rest") {
      if (run.hp < run.maxHp * 0.6) restHeal(run);
      else {
        const idx = run.deck.findIndex((d) => !d.up && cardDef(d).dmg >= 9);
        if (idx >= 0) restUpgrade(run, idx); else restHeal(run);
      }
    } else if (run.screen === "shop") {
      if (run.gold >= 160) buyShopRelic(run);
      const idx = run.shop.cards.findIndex((i) => !i.sold && i.price <= run.gold - 20);
      if (idx >= 0) buyShopCard(run, idx);
      leaveRoom(run);
    } else if (run.screen === "event") {
      chooseEvent(run, run.hp > 30 ? 0 : 1);
      if (run.screen === "event") leaveRoom(run);
    } else break; // win / lose
  }
  return run;
}

export { BEATS };
