// Non-combat screens: the branching vault map (the road ahead, floor by
// floor), card rewards, the shop, rest/upgrade, story events, and the
// win/lose ledger. Deck and help overlays draw above any screen.

import { cardDef, ELEMENT_COLOR } from "./cards-catalog.js";
import { NODE_META, reachableNodes } from "./run-map-generator.js";
import { floorOf, score } from "./run-state.js";
import { RELIC_BY_ID, POTION_BY_ID } from "./relics-and-potions.js";
import { panel, text, bar, button, wrapText, INK, DIM, GOLD, RED } from "./render-panels.js";
import { drawCard } from "./render-combat.js";

const AX = 212, AW = 856;

function roomTitle(ctx, title, sub, color = GOLD) {
  panel(ctx, AX, 62, AW, 650, "rgba(10,16,24,0.72)");
  text(ctx, title, AX + AW / 2, 102, 28, color, "center", true);
  if (sub) text(ctx, sub, AX + AW / 2, 132, 14.5, DIM, "center");
}

export function drawMap(ctx, run, ui) {
  roomTitle(ctx, "THE VAULT — CHOOSE YOUR DESCENT",
    `floor ${floorOf(run)}/12 · ♥ ${run.hp}/${run.maxHp} · ◈ ${run.gold} · deck ${run.deck.length} · click a lit room (keys 1–3)`);
  const reach = reachableNodes(run);
  const xFor = (col) => AX + AW / 2 + (col - 1) * 210;
  const yFor = (floor) => 654 - floor * 38;
  // Edges first.
  for (const nodes of run.map) for (const node of nodes) {
    for (const col of node.next) {
      const below = run.map[node.floor]?.find((n) => n.col === col);
      if (!below) continue;
      const active = run.node === node;
      ctx.strokeStyle = active ? GOLD : "rgba(232,227,213,0.22)";
      ctx.lineWidth = active ? 2.5 : 1.2;
      ctx.beginPath();
      ctx.moveTo(xFor(node.col), yFor(node.floor));
      ctx.lineTo(xFor(below.col), yFor(below.floor));
      ctx.stroke();
    }
  }
  for (const nodes of run.map) for (const node of nodes) {
    const x = xFor(node.col), y = yFor(node.floor);
    const meta = NODE_META[node.kind];
    const isReach = reach.includes(node);
    const isHere = run.node === node;
    ctx.fillStyle = node.done ? meta.color : isReach ? "rgba(255,209,102,0.25)" : "rgba(255,255,255,0.08)";
    ctx.strokeStyle = isHere ? "#fff" : isReach ? GOLD : "rgba(255,255,255,0.3)";
    ctx.lineWidth = isHere || isReach ? 2.5 : 1;
    ctx.beginPath(); ctx.arc(x, y, node.kind === "boss" ? 21 : 16, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    text(ctx, meta.glyph, x, y + 0.5, node.kind === "boss" ? 18 : 14, node.done ? "#10141c" : isReach ? GOLD : DIM, "center", true);
    if (node.kind === "boss")
      text(ctx, meta.label, x + 30, y, 11.5, RED, "left", true);
    else if (isReach)
      text(ctx, meta.label, x + 24, y, 11.5, GOLD, "left", true);
    if (isReach) ui.hits.push({ x: x - 60, y: y - 22, w: 120, h: 52, action: "enter-node", data: node });
  }
  text(ctx, "FLOOR", AX + 52, yFor(12) - 26, 11, DIM, "center", true);
  for (let f = 1; f <= 12; f++) text(ctx, String(f), AX + 52, yFor(f), 11, DIM, "center");
  // Legend.
  let lx = AX + 36;
  const legend = [["battle", "Battle"], ["elite", "Elite·relic"], ["rest", "Rest/Upgrade"],
    ["shop", "Shop"], ["event", "Unknown"], ["treasure", "Treasure"], ["boss", "Boss"]];
  for (const [kind, label] of legend) {
    text(ctx, `${NODE_META[kind].glyph} ${label}`, lx, 700, 11.5, NODE_META[kind].color, "left", true);
    lx += label.length * 7.4 + 26;
  }
  if (run.message) text(ctx, run.message, AX + AW / 2, 158, 13.5, "#8fd8e8", "center", true);
}

export function drawReward(ctx, run, ui) {
  const r = run.reward;
  roomTitle(ctx, r.title,
    `+${r.gold} gold${r.relic ? ` · relic: ${RELIC_BY_ID[r.relic].name}` : ""}${r.potion ? ` · potion: ${POTION_BY_ID[r.potion].name}` : ""} · deck ${run.deck.length} cards`);
  if (r.relic) {
    panel(ctx, AX + AW / 2 - 260, 152, 520, 52, "rgba(50,38,10,0.9)");
    text(ctx, `${RELIC_BY_ID[r.relic].glyph} ${RELIC_BY_ID[r.relic].name} — ${RELIC_BY_ID[r.relic].text}`,
      AX + AW / 2, 178, 14, GOLD, "center", true);
  }
  if (r.cards.length) {
    text(ctx, "CHOOSE 1 CARD FOR YOUR DECK (keys 1–3)", AX + AW / 2, 238, 15, INK, "center", true);
    r.cards.forEach((entry, i) => {
      const x = AX + AW / 2 - 270 + i * 190;
      drawCard(ctx, entry, x, 262, 170, 238, { key: String(i + 1) });
      text(ctx, cardDef(entry).rarity.toUpperCase(), x + 85, 522, 11, DIM, "center", true);
      ui.hits.push({ x, y: 262, w: 170, h: 238, action: "take-reward", data: i });
    });
    button(ctx, ui, AX + AW / 2 - 110, 556, 220, 48, "SKIP — TAKE NOTHING", "take-reward", null, DIM, 14);
  } else {
    button(ctx, ui, AX + AW / 2 - 110, 320, 220, 52, "CONTINUE ▸", "take-reward", null, GOLD, 16);
  }
  text(ctx, `♥ ${run.hp}/${run.maxHp} · ◈ ${run.gold} gold · floor ${floorOf(run)}/12`, AX + AW / 2, 640, 14, DIM, "center");
}

export function drawShop(ctx, run, ui) {
  const shop = run.shop;
  roomTitle(ctx, "◈ THE PAPER-BOAT SHOP", `you hold ◈ ${run.gold} gold · deck ${run.deck.length} · potions ${run.potions.length}/3`);
  shop.cards.forEach((item, i) => {
    const x = AX + 44 + i * 196;
    drawCard(ctx, item.entry, x, 168, 176, 246, { dim: item.sold || run.gold < item.price });
    button(ctx, ui, x + 18, 428, 140, 40, item.sold ? "SOLD" : `BUY ◈ ${item.price}`,
      "buy-card", i, item.sold ? DIM : GOLD, 14);
  });
  let y = 506;
  if (shop.relic) {
    const r = RELIC_BY_ID[shop.relic.id];
    button(ctx, ui, AX + 44, y, 380, 44, `${r.glyph} ${r.name} — ${shop.relic.sold ? "SOLD" : `◈ ${shop.relic.price}`}`,
      "buy-relic", null, GOLD, 14);
    text(ctx, r.text, AX + 440, y + 22, 12.5, DIM);
    y += 58;
  }
  const p = POTION_BY_ID[shop.potion.id];
  button(ctx, ui, AX + 44, y, 380, 44, `${p.glyph} ${p.name} — ${shop.potion.sold ? "SOLD" : `◈ ${shop.potion.price}`}`,
    "buy-potion", null, p.color, 14);
  text(ctx, p.text, AX + 440, y + 22, 12.5, DIM);
  button(ctx, ui, AX + AW - 244, y, 200, 44, shop.removed ? "CARD BURNED ✓" : `BURN A CARD ◈ ${shop.removePrice}`,
    "toggle-remove", null, RED, 13);
  button(ctx, ui, AX + AW / 2 - 110, 652, 220, 46, "LEAVE SHOP ▸", "leave-room", null, GOLD, 15);
  if (run.message) text(ctx, run.message, AX + AW / 2, 636, 13, "#8fd8e8", "center", true);
}

export function drawRest(ctx, run, ui) {
  roomTitle(ctx, "☾ A DRY ALCOVE", `floor ${floorOf(run)}/12 · ♥ ${run.hp}/${run.maxHp} · choose one`);
  button(ctx, ui, AX + 90, 190, 320, 84, `REST — heal ${Math.round(run.maxHp * 0.3)} HP`, "rest-heal", null, "#7ed957", 17);
  text(ctx, "Dry your pages by candlelight.", AX + 250, 292, 13, DIM, "center");
  text(ctx, "OR UPGRADE A CARD (click it):", AX + 600, 196, 14, GOLD, "center", true);
  const plain = run.deck.map((d, i) => [d, i]).filter(([d]) => !d.up).slice(0, 12);
  plain.forEach(([entry, deckIdx], i) => {
    const x = AX + 452 + (i % 4) * 102;
    const y = 222 + Math.floor(i / 4) * 142;
    drawCard(ctx, entry, x, y, 94, 132, {});
    ui.hits.push({ x, y, w: 94, h: 132, action: "rest-upgrade", data: deckIdx });
  });
  if (!plain.length) text(ctx, "every card already upgraded", AX + 600, 260, 13, DIM, "center");
}

export function drawEvent(ctx, run, ui) {
  const ev = run.event;
  roomTitle(ctx, ev.title, `floor ${floorOf(run)}/12 · ♥ ${run.hp}/${run.maxHp} · ◈ ${run.gold}`);
  panel(ctx, AX + 128, 196, 600, 110);
  wrapText(ctx, ev.text, AX + AW / 2, 232, 540, 16, INK, 22, "center");
  if (!ev.result) {
    ev.choices.forEach((choice, i) => {
      button(ctx, ui, AX + AW / 2 - 280, 352 + i * 76, 560, 58, choice.label, "event-choice", i, GOLD, 15);
    });
  } else {
    panel(ctx, AX + 128, 352, 600, 84, "rgba(20,40,34,0.9)");
    wrapText(ctx, ev.result, AX + AW / 2, 384, 540, 15.5, "#a7e8c3", 21, "center");
    button(ctx, ui, AX + AW / 2 - 110, 480, 220, 52, "CONTINUE ▸", "leave-room", null, GOLD, 16);
  }
}

export function drawEnd(ctx, run, ui) {
  const won = run.screen === "win";
  roomTitle(ctx, won ? "✦ THE LEDGER IS CLOSED — YOU WIN" : "☠ THE WATER TAKES YOUR NAME",
    won ? "The First Archivist dissolves. The vault exhales." : `You fell on floor ${floorOf(run)}/12. The clerks file what is left.`,
    won ? GOLD : RED);
  const s = run.stats;
  const rows = [
    ["final score", score(run).toLocaleString("en-US")],
    ["floors descended", `${floorOf(run)}/12`],
    ["enemies dissolved", s.kills],
    ["damage dealt / taken", `${s.damage} / ${s.damageTaken}`],
    ["cards played", s.cardsPlayed],
    ["trinity combos", s.trinities],
    ["deck size", run.deck.length],
    ["relics claimed", run.relics.length],
    ["gold earned", s.goldEarned],
    ["seed", run.seed],
  ];
  rows.forEach(([label, val], i) => {
    const y = 216 + i * 36;
    text(ctx, label, AX + AW / 2 - 190, y, 16, DIM);
    text(ctx, String(val), AX + AW / 2 + 190, y, 16, INK, "right", true);
  });
  button(ctx, ui, AX + AW / 2 - 150, 596, 300, 56, "DESCEND AGAIN (R)", "restart", null, GOLD, 17);
}

export function drawDeckOverlay(ctx, run, ui, removeMode) {
  ctx.fillStyle = "rgba(4,6,10,0.86)";
  ctx.fillRect(0, 0, 1280, 720);
  text(ctx, removeMode ? "BURN WHICH CARD? (click · Esc cancels)" : `YOUR DECK — ${run.deck.length} CARDS (D / Esc closes)`,
    640, 44, 20, GOLD, "center", true);
  const sorted = run.deck.map((d, i) => [d, i])
    .sort((a, b) => cardDef(a[0]).el.localeCompare(cardDef(b[0]).el) || cardDef(a[0]).cost - cardDef(b[0]).cost);
  sorted.forEach(([entry, deckIdx], i) => {
    const x = 56 + (i % 10) * 118;
    const y = 76 + Math.floor(i / 10) * 168;
    if (y > 560) return;
    drawCard(ctx, entry, x, y, 108, 152, {});
    if (removeMode) ui.hits.push({ x, y, w: 108, h: 152, action: "remove-card", data: deckIdx });
  });
}

export function drawHelpOverlay(ctx) {
  ctx.fillStyle = "rgba(4,6,10,0.88)";
  ctx.fillRect(0, 0, 1280, 720);
  panel(ctx, 290, 70, 700, 580);
  text(ctx, "HOW TO DESCEND", 640, 112, 24, GOLD, "center", true);
  const lines = [
    "Descend 12 floors of the flooded vault and slay THE FIRST ARCHIVIST.",
    "Each turn: 3 Energy, draw 5. Click a card (or keys 1–5), click an enemy to target it.",
    "Enemy INTENT banners show the exact next move — block the number you see.",
    "",
    "👁 THE VAULT READS YOU: every card is tallied by ink (▲ Ember ✿ Thorn ≈ Tide).",
    "At 3 plays of one ink in a combat, enemies WARD it: that ink's damage halves,",
    "and their attacks switch to the counter-ink (Ember > Thorn > Tide > Ember).",
    "Play all 3 inks in one turn for TRINITY: +1 Energy and draw 1.",
    "",
    "Win rooms to draft 1 of 3 cards. Elites ♛ drop relics. Rests heal or upgrade.",
    "Shops sell cards, relics, potions — and burn a card out of your deck.",
    "Poison ticks at enemy turn start. Vulnerable = +50% damage taken. Weak = −25% dealt.",
    "",
    "Keys: 1–5 play/choose · E end turn · D deck · H help · M mute · R restart",
    "Same seed = same descent. Add ?seed=N to the address to replay one.",
  ];
  lines.forEach((line, i) => text(ctx, line, 640, 158 + i * 30, 15, INK, "center"));
}
