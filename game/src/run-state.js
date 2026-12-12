// One descent of the vault: HP, gold, deck, relics, potions, the map, and
// the screen flow map -> room -> reward -> map ... -> boss -> win/lose.
// Screens: "map" | "combat" | "reward" | "shop" | "rest" | "event" |
// "treasure" | "win" | "lose". All randomness flows from run.rng.

import { starterDeck, rollRewardCards, cardDef } from "./cards-catalog.js";
import { generateMap, reachableNodes, FLOORS } from "./run-map-generator.js";
import { rollEncounter } from "./enemies-and-intents.js";
import { startCombat, log } from "./combat-engine.js";
import { rollRelic, rollPotion, relicSum, RELIC_BY_ID } from "./relics-and-potions.js";
import { makeRng } from "./seeded-random.js";

export function newRun(seed) {
  const rng = makeRng(seed);
  return {
    seed, rng, screen: "map",
    hp: 80, maxHp: 80, gold: 99,
    deck: starterDeck(), relics: [], potions: ["tide-tonic"],
    map: generateMap(rng), node: null, combat: null,
    reward: null, shop: null, event: null, message: "",
    stats: { kills: 0, damage: 0, damageTaken: 0, cardsPlayed: 0, trinities: 0, turns: 0, potionsUsed: 0, goldEarned: 0 },
  };
}

export function floorOf(run) {
  return run.node ? run.node.floor : 0;
}

export function score(run) {
  const s = run.stats;
  return floorOf(run) * 400 + s.kills * 120 + s.trinities * 150 +
    run.deck.length * 25 + run.relics.length * 200 + run.gold * 2 +
    (run.screen === "win" ? 5000 + run.hp * 20 : 0);
}

export function enterNode(run, node) {
  if (!reachableNodes(run).includes(node)) return false;
  run.node = node;
  node.done = true;
  if (node.kind === "battle" || node.kind === "elite" || node.kind === "boss") {
    startCombat(run, rollEncounter(run.rng, node.floor, node.kind));
    run.screen = "combat";
  } else if (node.kind === "rest") {
    run.screen = "rest";
  } else if (node.kind === "shop") {
    run.shop = makeShop(run);
    run.screen = "shop";
  } else if (node.kind === "treasure") {
    const relic = rollRelic(run.rng, run.relics);
    const gold = run.rng.range(60, 110);
    run.gold += gold;
    run.stats.goldEarned += gold;
    if (relic) gainRelic(run, relic);
    run.reward = { cards: [], gold, relic, potion: null, title: "TREASURE VAULT" };
    run.screen = "reward";
  } else {
    run.event = rollEvent(run);
    run.screen = "event";
  }
  return true;
}

export function gainRelic(run, id) {
  run.relics.push(id);
  const maxHp = RELIC_BY_ID[id].maxHp || 0;
  if (maxHp) { run.maxHp += maxHp; run.hp += maxHp; }
}

/** Called when combat.over flips: pay out and move to the reward screen. */
export function settleCombat(run) {
  const c = run.combat;
  if (!c || !c.over) return;
  if (c.over === "lose") { run.screen = "lose"; return; }
  const kind = run.node.kind;
  if (kind === "boss") { run.screen = "win"; return; }
  const gold = kind === "elite" ? run.rng.range(55, 85) : run.rng.range(18, 38);
  run.gold += gold;
  run.stats.goldEarned += gold;
  const relic = kind === "elite" ? rollRelic(run.rng, run.relics) : null;
  if (relic) gainRelic(run, relic);
  const potion = run.potions.length < 3 && run.rng() < 0.45 ? rollPotion(run.rng) : null;
  if (potion) run.potions.push(potion);
  run.reward = {
    cards: rollRewardCards(run.rng, run.node.floor),
    gold, relic, potion,
    title: kind === "elite" ? "ELITE SLAIN — RELIC CLAIMED" : "ROOM CLEARED",
  };
  run.screen = "reward";
}

export function takeRewardCard(run, idx) {
  if (run.screen !== "reward") return;
  if (idx != null && run.reward.cards[idx]) {
    run.deck.push(run.reward.cards[idx]);
    run.message = `${cardDef(run.reward.cards[idx]).name} added to your deck (${run.deck.length} cards).`;
  } else {
    run.message = "You leave the pages where they lie.";
  }
  run.reward = null;
  run.combat = null;
  run.screen = "map";
}

function makeShop(run) {
  const discount = 1 - relicSum(run.relics, "shopDiscount");
  const price = (base) => Math.round(base * discount);
  return {
    cards: rollRewardCards(run.rng, run.node.floor, 4).map((entry) => ({
      entry, price: price(cardDef(entry).rarity === "rare" ? 150 : cardDef(entry).rarity === "uncommon" ? 95 : 55),
      sold: false,
    })),
    relic: (() => { const id = rollRelic(run.rng, run.relics); return id ? { id, price: price(160), sold: false } : null; })(),
    potion: { id: rollPotion(run.rng), price: price(45), sold: false },
    removePrice: price(75),
    removed: false,
  };
}

export function buyShopCard(run, idx) {
  const item = run.shop?.cards[idx];
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  run.deck.push(item.entry);
  run.message = `Bought ${cardDef(item.entry).name} for ${item.price} gold.`;
  return true;
}

export function buyShopRelic(run) {
  const item = run.shop?.relic;
  if (!item || item.sold || run.gold < item.price) return false;
  run.gold -= item.price;
  item.sold = true;
  gainRelic(run, item.id);
  run.message = `Relic claimed: ${RELIC_BY_ID[item.id].name}.`;
  return true;
}

export function buyShopPotion(run) {
  const item = run.shop?.potion;
  if (!item || item.sold || run.gold < item.price || run.potions.length >= 3) return false;
  run.gold -= item.price;
  item.sold = true;
  run.potions.push(item.id);
  return true;
}

export function removeCardAtShop(run, deckIdx) {
  const shop = run.shop;
  if (!shop || shop.removed || run.gold < shop.removePrice || !run.deck[deckIdx]) return false;
  run.gold -= shop.removePrice;
  shop.removed = true;
  run.message = `${cardDef(run.deck[deckIdx]).name} burned from the deck.`;
  run.deck.splice(deckIdx, 1);
  return true;
}

export function leaveRoom(run) {
  run.shop = null;
  run.event = null;
  run.combat = null;
  run.screen = "map";
}

export function restHeal(run) {
  const amount = Math.round(run.maxHp * 0.3) + relicSum(run.relics, "restBonus");
  run.hp = Math.min(run.maxHp, run.hp + amount);
  run.message = `You dry your pages by candlelight: +${amount} HP.`;
  leaveRoom(run);
}

export function restUpgrade(run, deckIdx) {
  const entry = run.deck[deckIdx];
  if (!entry || entry.up) return false;
  entry.up = true;
  run.message = `${cardDef(entry).name} — the ink dries stronger.`;
  leaveRoom(run);
  return true;
}

const EVENTS = [
  {
    id: "flooded-altar", title: "THE FLOODED ALTAR",
    text: "An altar of swollen hymnals. Something glitters under the water — and something breathes.",
    choices: [
      { label: "Reach in (−8 HP, gain a relic)", apply(run) {
          run.hp -= 8;
          const relic = rollRelic(run.rng, run.relics);
          if (relic) gainRelic(run, relic);
          return relic ? `Teeth graze your wrist. You pull out ${RELIC_BY_ID[relic].name}.` : "Teeth graze your wrist. Nothing but teeth.";
        } },
      { label: "Pray (+14 HP)", apply(run) { run.hp = Math.min(run.maxHp, run.hp + 14); return "The water stills. +14 HP."; } },
    ],
  },
  {
    id: "ink-merchant", title: "THE INK MERCHANT",
    text: "A figure in a paper boat offers a sealed page. \"One card, sight unseen. 40 gold.\"",
    choices: [
      { label: "Buy the sealed page (−40 gold)", apply(run) {
          if (run.gold < 40) return "Your purse is too light. The boat drifts on.";
          run.gold -= 40;
          const [card] = rollRewardCards(run.rng, run.node.floor, 1);
          card.up = true;
          run.deck.push(card);
          return `The seal breaks: ${cardDef(card).name}, already upgraded.`;
        } },
      { label: "Trade blood for ink (−10 HP, +70 gold)", apply(run) {
          run.hp -= 10; run.gold += 70; run.stats.goldEarned += 70;
          return "It drinks, and pays. +70 gold.";
        } },
    ],
  },
  {
    id: "marginalia", title: "LIVING MARGINALIA",
    text: "Doodles crawl in the margins of a chained tome, begging to be let into your deck.",
    choices: [
      { label: "Free a doodle (add a random card+)", apply(run) {
          const [card] = rollRewardCards(run.rng, run.node.floor, 1);
          card.up = true;
          run.deck.push(card);
          return `${cardDef(card).name} scampers into your deck.`;
        } },
      { label: "Burn the tome (+50 gold)", apply(run) {
          run.gold += 50; run.stats.goldEarned += 50;
          return "The doodles scream in three inks. +50 gold of gilt.";
        } },
    ],
  },
  {
    id: "drowned-choir", title: "THE DROWNED CHOIR",
    text: "Voices harmonise under the floorboards, teaching a chord in Ember, Thorn and Tide.",
    choices: [
      { label: "Sing along (upgrade a random card)", apply(run) {
          const plain = run.deck.filter((d) => !d.up);
          if (!plain.length) return "Every page already sings.";
          const pick = plain[run.rng.int(plain.length)];
          pick.up = true;
          return `The chord settles into ${cardDef(pick).name}.`;
        } },
      { label: "Cover your ears (+10 HP)", apply(run) {
          run.hp = Math.min(run.maxHp, run.hp + 10);
          return "Silence, and rest. +10 HP.";
        } },
    ],
  },
];

function rollEvent(run) {
  const ev = EVENTS[run.rng.int(EVENTS.length)];
  return { ...ev, result: null };
}

export function chooseEvent(run, idx) {
  if (!run.event || run.event.result) return;
  run.event.result = run.event.choices[idx].apply(run);
  if (run.hp <= 0) { run.hp = 0; run.screen = "lose"; }
}

export { FLOORS };
