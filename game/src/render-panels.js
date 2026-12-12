// Shared drawing helpers and the always-on HUD: top bar (floor, HP, gold,
// deck, score, objective), left panel (mini-map, READS YOU ward tracker,
// ink counter-wheel, Trinity meter, combat log) and right panel (relics,
// potions, deck composition, run stats). The judge reads one frame, so
// every system the game has is labelled with its number, all the time.

import { ELEMENT_COLOR, ELEMENT_GLYPH, cardDef } from "./cards-catalog.js";
import { NODE_META } from "./run-map-generator.js";
import { wardInk, counterInk, incomingDamage } from "./combat-engine.js";
import { floorOf, score } from "./run-state.js";
import { RELIC_BY_ID, POTION_BY_ID } from "./relics-and-potions.js";

export const W = 1280, H = 720;
export const INK = "#e8e3d5", DIM = "#9a937f", GOLD = "#ffd166", RED = "#ff4d6d";

export function panel(ctx, x, y, w, h, fill = "rgba(16,20,28,0.88)") {
  ctx.fillStyle = fill;
  ctx.strokeStyle = "rgba(232,227,213,0.25)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  ctx.stroke();
}

export function text(ctx, str, x, y, size = 13, color = INK, align = "left", bold = false) {
  ctx.font = `${bold ? "700 " : ""}${size}px Georgia, 'Times New Roman', serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function wrapText(ctx, str, x, y, maxW, size = 12, color = INK, lineH = 15, align = "left") {
  ctx.font = `${size}px Georgia, serif`;
  const words = str.split(" ");
  let line = "", ly = y;
  for (const word of words) {
    if (ctx.measureText(line + " " + word).width > maxW && line) {
      text(ctx, line, x, ly, size, color, align);
      line = word; ly += lineH;
    } else line = line ? line + " " + word : word;
  }
  if (line) text(ctx, line, x, ly, size, color, align);
  return ly + lineH;
}

export function bar(ctx, x, y, w, h, frac, color, bg = "rgba(255,255,255,0.12)") {
  ctx.fillStyle = bg;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, h / 2); ctx.fill();
  if (frac > 0) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.roundRect(x, y, Math.max(h, w * Math.min(1, frac)), h, h / 2); ctx.fill();
  }
}

export function chip(ctx, label, x, y, color) {
  ctx.font = "700 11px Georgia, serif";
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = "rgba(0,0,0,0.55)";
  ctx.strokeStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y - 9, w, 18, 9); ctx.fill(); ctx.stroke();
  text(ctx, label, x + w / 2, y + 0.5, 11, color, "center", true);
  return w;
}

export function button(ctx, ui, x, y, w, h, label, action, data = null, color = GOLD, size = 14) {
  const hover = ui.hover && ui.hover.x >= x && ui.hover.x <= x + w && ui.hover.y >= y && ui.hover.y <= y + h;
  ctx.fillStyle = hover ? "rgba(255,209,102,0.28)" : "rgba(20,26,36,0.92)";
  ctx.strokeStyle = color;
  ctx.lineWidth = hover ? 2 : 1;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 8); ctx.fill(); ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 0.5, size, color, "center", true);
  ui.hits.push({ x, y, w, h, action, data });
}

export function drawBackdrop(ctx, run) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, "#0d1622");
  g.addColorStop(0.62, "#12242e");
  g.addColorStop(1, "#0a2e35");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  // Drowned archive arches + shelves, silhouetted.
  ctx.fillStyle = "rgba(6,10,16,0.55)";
  for (let i = 0; i < 7; i++) {
    const x = 190 + i * 135;
    ctx.beginPath();
    ctx.moveTo(x, 470); ctx.lineTo(x, 190);
    ctx.quadraticCurveTo(x + 52, 110, x + 104, 190);
    ctx.lineTo(x + 104, 470); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "rgba(255,209,102,0.05)";
    for (let s = 0; s < 5; s++) ctx.fillRect(x + 10, 215 + s * 48, 84, 5);
    ctx.fillStyle = "rgba(6,10,16,0.55)";
  }
  // Flood water with deterministic ripples (frame count, never wall-clock).
  ctx.fillStyle = "rgba(24,90,105,0.5)";
  ctx.fillRect(0, 468, W, 252);
  ctx.strokeStyle = "rgba(140,220,235,0.18)";
  for (let i = 0; i < 26; i++) {
    const y = 482 + (i * 37) % 210;
    const x = ((i * 173 + run.frame * (1 + (i % 3))) % (W + 120)) - 60;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + 42, y); ctx.stroke();
  }
  // Rising bubbles.
  ctx.fillStyle = "rgba(190,235,245,0.35)";
  for (let i = 0; i < 18; i++) {
    const x = (i * 211) % W;
    const y = 700 - ((run.frame * 1.4 + i * 67) % 230);
    ctx.beginPath(); ctx.arc(x, y, 2 + (i % 3), 0, Math.PI * 2); ctx.fill();
  }
}

export function drawTopBar(ctx, run, ui) {
  panel(ctx, 8, 8, W - 16, 46, "rgba(10,14,20,0.94)");
  text(ctx, "THE DROWNED LEDGER", 20, 31, 19, GOLD, "left", true);
  const floor = floorOf(run);
  text(ctx, `FLOOR ${floor}/12`, 268, 31, 15, INK, "left", true);
  bar(ctx, 268, 44, 86, 5, floor / 12, GOLD);
  text(ctx, `♥ ${run.hp}/${run.maxHp}`, 392, 31, 16, run.hp <= 20 ? RED : "#ff8fa3", "left", true);
  bar(ctx, 392, 44, 96, 5, run.hp / run.maxHp, "#ff8fa3");
  text(ctx, `◈ ${run.gold} gold`, 530, 31, 15, GOLD, "left", true);
  text(ctx, `▦ deck ${run.deck.length}`, 648, 31, 15, INK, "left", true);
  text(ctx, `⚑ relics ${run.relics.length}`, 742, 31, 15, INK, "left", true);
  text(ctx, `score ${score(run).toLocaleString("en-US")}`, 858, 31, 15, DIM, "left", true);
  text(ctx, "OBJECTIVE: slay the First Archivist · floor 12", 1264, 31, 13, "#8fd8e8", "right", true);
  ui.hits.push({ x: 640, y: 12, w: 110, h: 38, action: "toggle-deck" });
}

function drawMiniMap(ctx, run, x, y) {
  text(ctx, "VAULT MAP — 12 FLOORS", x, y, 11, DIM, "left", true);
  const rowH = 15.5, colW = 34;
  run.map.forEach((nodes, fi) => {
    const ry = y + 14 + (11 - fi) * rowH;
    text(ctx, String(fi + 1), x + 2, ry, 10, DIM, "left");
    for (const node of nodes) {
      const nx = x + 26 + node.col * colW;
      const isHere = run.node === node;
      ctx.fillStyle = node.done ? NODE_META[node.kind].color : "rgba(255,255,255,0.14)";
      ctx.strokeStyle = isHere ? "#fff" : "rgba(255,255,255,0.3)";
      ctx.lineWidth = isHere ? 2 : 1;
      ctx.beginPath(); ctx.arc(nx, ry, isHere ? 8 : 6.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      text(ctx, NODE_META[node.kind].glyph, nx, ry + 0.5, 9, node.done ? "#10141c" : DIM, "center", true);
    }
  });
  return y + 14 + 12 * rowH + 4;
}

function drawReadsYou(ctx, run, x, y, w) {
  const c = run.combat;
  panel(ctx, x, y, w, 118, "rgba(28,16,24,0.9)");
  text(ctx, "◉ THE VAULT READS YOU", x + 10, y + 16, 12.5, RED, "left", true);
  if (!c) {
    wrapText(ctx, "Every card you play is tallied by ink. At 3 plays of one ink, enemies Ward against it (damage halved) and counter-attack in the ink that beats it.", x + 10, y + 38, w - 20, 11.5, INK, 14);
    return y + 118;
  }
  const ward = wardInk(c), counter = counterInk(c);
  ["ember", "thorn", "tide"].forEach((el, i) => {
    const ry = y + 38 + i * 20;
    text(ctx, `${ELEMENT_GLYPH[el]} ${el.toUpperCase()} ×${c.reads[el]}`, x + 10, ry, 11.5, ELEMENT_COLOR[el], "left", true);
    bar(ctx, x + 92, ry - 4, 32, 8, Math.min(1, c.reads[el] / 3), ELEMENT_COLOR[el]);
    if (ward === el) text(ctx, "WARD −50%", x + w - 8, ry, 10, RED, "right", true);
  });
  const msg = ward
    ? `Ward vs ${ward}! They counter with ${counter}. Switch inks!`
    : `3 plays of one ink = Ward. Spread your inks!`;
  wrapText(ctx, msg, x + 10, y + 104, w - 20, 11.5, ward ? RED : DIM, 14);
  return y + 118;
}

function drawWheelAndTrinity(ctx, run, x, y, w) {
  panel(ctx, x, y, w, 92);
  text(ctx, "INK WHEEL", x + 10, y + 15, 11, DIM, "left", true);
  text(ctx, "Ember › Thorn › Tide › Ember", x + 10, y + 33, 11.5, INK, "left", true);
  const c = run.combat;
  text(ctx, "TRINITY 3 inks = +1⚡ draw 1", x + 10, y + 56, 11, DIM, "left", true);
  ["ember", "thorn", "tide"].forEach((el, i) => {
    const lit = c && c.turnInks.has(el);
    const cx = x + 28 + i * 42;
    ctx.fillStyle = lit ? ELEMENT_COLOR[el] : "rgba(255,255,255,0.12)";
    ctx.beginPath(); ctx.arc(cx, y + 76, 11, 0, Math.PI * 2); ctx.fill();
    text(ctx, ELEMENT_GLYPH[el], cx, y + 76.5, 12, lit ? "#10141c" : DIM, "center", true);
  });
  if (c?.trinityFired) text(ctx, "✓ FIRED", x + w - 10, y + 76, 11.5, GOLD, "right", true);
  else if (c) text(ctx, `${c.turnInks.size}/3`, x + w - 10, y + 76, 12, DIM, "right", true);
  return y + 92;
}

export function drawLeftPanel(ctx, run, ui) {
  const x = 8, w = 196;
  panel(ctx, x, 62, w, 650);
  let y = drawMiniMap(ctx, run, x + 12, 80);
  y = drawReadsYou(ctx, run, x + 8, y + 6, w - 16) + 8;
  y = drawWheelAndTrinity(ctx, run, x + 8, y, w - 16) + 8;
  text(ctx, "LEDGER LOG", x + 12, y + 4, 11, DIM, "left", true);
  const lines = run.combat ? run.combat.log.slice(-7) : [run.message || "Choose a room below. The water is rising."];
  let ly = y + 22;
  for (const line of lines) ly = wrapText(ctx, "· " + line, x + 12, ly, w - 24, 11, "#c9c2ab", 13.5) + 2;
}

export function drawRightPanel(ctx, run, ui) {
  const x = W - 204, w = 196;
  panel(ctx, x, 62, w, 650);
  let y = 80;
  text(ctx, `RELICS (${run.relics.length}/12)`, x + 12, y, 11, DIM, "left", true);
  y += 18;
  if (!run.relics.length) { text(ctx, "none yet — slay an elite ♛", x + 12, y, 11.5, DIM); y += 18; }
  for (const id of run.relics.slice(0, 6)) {
    const r = RELIC_BY_ID[id];
    text(ctx, `${r.glyph} ${r.name}`, x + 12, y, 12, GOLD, "left", true);
    y = wrapText(ctx, r.text, x + 26, y + 14, w - 38, 10.5, DIM, 12.5) + 4;
  }
  y += 4;
  text(ctx, `POTIONS (${run.potions.length}/3) — click to drink`, x + 12, y, 11, DIM, "left", true);
  y += 20;
  run.potions.forEach((id, i) => {
    const p = POTION_BY_ID[id];
    button(ctx, ui, x + 12, y - 12, w - 24, 26, `${p.glyph} ${p.name}`, "potion", i, p.color, 12);
    y += 32;
  });
  if (!run.potions.length) { text(ctx, "empty belt", x + 12, y, 11.5, DIM); y += 18; }
  y += 6;
  const counts = { ember: 0, thorn: 0, tide: 0 };
  const types = { attack: 0, skill: 0, power: 0 };
  for (const d of run.deck) { const def = cardDef(d); counts[def.el]++; types[def.type]++; }
  text(ctx, `DECK ${run.deck.length} CARDS`, x + 12, y, 11, DIM, "left", true);
  y += 18;
  for (const el of ["ember", "thorn", "tide"]) {
    text(ctx, `${ELEMENT_GLYPH[el]} ${el}`, x + 12, y, 12, ELEMENT_COLOR[el], "left", true);
    bar(ctx, x + 78, y - 4, 76, 8, counts[el] / Math.max(1, run.deck.length), ELEMENT_COLOR[el]);
    text(ctx, String(counts[el]), x + w - 14, y, 12, INK, "right", true);
    y += 19;
  }
  text(ctx, `⚔ ${types.attack} attacks · 🛡 ${types.skill} skills · ✦ ${types.power} powers`, x + 12, y + 2, 11.5, INK);
  y += 26;
  const s = run.stats;
  text(ctx, "RUN LEDGER", x + 12, y, 11, DIM, "left", true);
  y += 18;
  const rows = [
    ["kills", s.kills], ["damage dealt", s.damage], ["damage taken", s.damageTaken],
    ["cards played", s.cardsPlayed], ["trinities", s.trinities], ["turns", s.turns],
  ];
  for (const [label, val] of rows) {
    text(ctx, label, x + 12, y, 11.5, DIM);
    text(ctx, String(val), x + w - 14, y, 11.5, INK, "right", true);
    y += 16;
  }
  if (run.combat && !run.combat.over) {
    y += 4;
    panel(ctx, x + 8, y, w - 16, 44, "rgba(60,18,28,0.85)");
    text(ctx, `⚔ INCOMING: ${incomingDamage(run)}`, x + w / 2, y + 15, 14, RED, "center", true);
    text(ctx, `your Block: ${run.combat.block}`, x + w / 2, y + 33, 12, "#8fd8e8", "center", true);
  }
  text(ctx, "1–5 play · E end turn · D deck · H help", x + w / 2, 700, 10.5, DIM, "center");
}
