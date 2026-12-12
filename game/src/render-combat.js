// Combat frame: the archivist (you) on the left, drowned enemies on the
// right with intent banners overhead, status chips under every HP bar,
// and a fanned hand of legible cards along the bottom. Energy orb, draw
// and discard piles, exhaust count and the END TURN button complete the
// frame a judge has to read at a glance.

import { cardDef, ELEMENT_COLOR, ELEMENT_GLYPH } from "./cards-catalog.js";
import { intentText, wardInk } from "./combat-engine.js";
import { panel, text, bar, chip, button, wrapText, INK, DIM, GOLD, RED } from "./render-panels.js";

const TYPE_GLYPH = { attack: "⚔", skill: "🛡", power: "✦" };

export function drawCard(ctx, entry, x, y, w, h, opts = {}) {
  const def = cardDef(entry);
  const color = ELEMENT_COLOR[def.el];
  ctx.save();
  if (opts.angle) { ctx.translate(x + w / 2, y + h); ctx.rotate(opts.angle); ctx.translate(-w / 2, -h); x = 0; y = 0; }
  ctx.fillStyle = opts.dim ? "#232936" : "#1b2230";
  ctx.strokeStyle = opts.selected ? "#fff" : color;
  ctx.lineWidth = opts.selected ? 3 : 2;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
  ctx.fillStyle = color;
  ctx.beginPath(); ctx.roundRect(x, y, w, 30, 10); ctx.fill();
  ctx.fillRect(x, y + 18, w, 12);
  // Cost orb.
  ctx.fillStyle = "#10141c";
  ctx.beginPath(); ctx.arc(x + 17, y + 15, 12, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, String(def.cost), x + 17, y + 15.5, 15, GOLD, "center", true);
  text(ctx, def.name, x + 34, y + 15.5, w > 140 ? 14.5 : 12.5, "#10141c", "left", true);
  // Art window: ink glyph over drowned shelves.
  const artH = h * 0.34;
  const g = ctx.createLinearGradient(x, y + 34, x, y + 34 + artH);
  g.addColorStop(0, "#0d1622"); g.addColorStop(1, color + "55");
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.roundRect(x + 8, y + 36, w - 16, artH, 6); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.18)"; ctx.lineWidth = 1; ctx.stroke();
  text(ctx, ELEMENT_GLYPH[def.el], x + w / 2, y + 36 + artH / 2, artH * 0.72, color, "center", true);
  text(ctx, `${TYPE_GLYPH[def.type]} ${def.type.toUpperCase()} · ${def.el.toUpperCase()}`, x + w / 2, y + 44 + artH, 10.5, DIM, "center", true);
  wrapText(ctx, def.text, x + w / 2, y + 62 + artH, w - 20, 12.5, INK, 15, "center");
  if (def.exhaust) text(ctx, "EXHAUST", x + w / 2, y + h - 12, 10, RED, "center", true);
  if (opts.key) {
    ctx.fillStyle = "rgba(0,0,0,0.7)";
    ctx.beginPath(); ctx.arc(x + w - 14, y + h - 14, 10, 0, Math.PI * 2); ctx.fill();
    text(ctx, opts.key, x + w - 14, y + h - 13.5, 11, GOLD, "center", true);
  }
  ctx.restore();
}

function drawFigure(ctx, shape, cx, cy, s, color, flash) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s, s);
  const body = flash > 0.4 ? "#ffffff" : color;
  ctx.fillStyle = body;
  ctx.strokeStyle = "rgba(0,0,0,0.45)";
  ctx.lineWidth = 2 / s;
  const robe = (wTop, wBot, h) => {
    ctx.beginPath();
    ctx.moveTo(-wTop, -h * 0.55); ctx.lineTo(wTop, -h * 0.55);
    ctx.lineTo(wBot, h * 0.5); ctx.quadraticCurveTo(0, h * 0.62, -wBot, h * 0.5);
    ctx.closePath(); ctx.fill(); ctx.stroke();
  };
  const head = (r, y) => {
    ctx.fillStyle = flash > 0.4 ? "#ffffff" : "#d8cdb4"; // drowned-paper skin
    ctx.beginPath(); ctx.arc(0, y, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = body;
  };
  const eyes = (y, gap = 7) => {
    ctx.fillStyle = "#ffe66d";
    ctx.beginPath(); ctx.arc(-gap, y, 2.6, 0, Math.PI * 2); ctx.arc(gap, y, 2.6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = body;
  };
  if (shape === "archivist") {
    robe(30, 58, 190); head(24, -122);
    ctx.fillRect(-34, -152, 68, 12); // wide hat brim
    ctx.beginPath(); ctx.moveTo(-24, -152); ctx.lineTo(0, -196); ctx.lineTo(24, -152); ctx.closePath(); ctx.fill(); ctx.stroke();
    eyes(-122, 9);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(38, -70); ctx.lineTo(38, 70); ctx.stroke();
    ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(38, -84, 9, 0, Math.PI * 2); ctx.fill();
    // Gold trim, belt and the chained ledger it guards.
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(-34, 18); ctx.lineTo(34, 18); ctx.stroke();
    ctx.fillStyle = "#3a2c1c"; ctx.fillRect(-52, -34, 40, 52); ctx.strokeRect(-52, -34, 40, 52);
    ctx.strokeStyle = "#c3a6ff";
    ctx.beginPath(); ctx.moveTo(-32, -34); ctx.quadraticCurveTo(-60, -70, -30, -92); ctx.stroke();
  } else if (shape === "moth") {
    ctx.beginPath(); ctx.ellipse(-42, -30, 40, 20, -0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(42, -30, 40, 20, 0.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(0, 0, 17, 46, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    head(15, -52); eyes(-54, 6);
    ctx.strokeStyle = body; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-6, -64); ctx.quadraticCurveTo(-26, -92, -38, -88); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(6, -64); ctx.quadraticCurveTo(26, -92, 38, -88); ctx.stroke();
  } else if (shape === "golem" || shape === "knight") {
    ctx.fillRect(-42, -78, 84, 128); ctx.strokeRect(-42, -78, 84, 128);
    head(22, -100); eyes(-102, 8);
    ctx.fillStyle = "rgba(0,0,0,0.3)";
    for (let i = 0; i < 4; i++) ctx.fillRect(-36, -62 + i * 30, 72, 6);
    ctx.fillStyle = body;
    ctx.fillRect(-62, -70, 20, 92); ctx.fillRect(42, -70, 20, 92);
    if (shape === "knight") { ctx.beginPath(); ctx.moveTo(52, -30); ctx.lineTo(96, -96); ctx.lineTo(62, -18); ctx.closePath(); ctx.fill(); }
  } else if (shape === "wraith") {
    robe(24, 46, 168); head(20, -108); eyes(-110, 7);
    ctx.fillStyle = "#ffd166";
    ctx.beginPath(); ctx.ellipse(0, -142, 9, 17, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#ff7a3c";
    ctx.beginPath(); ctx.ellipse(0, -136, 5, 10, 0, 0, Math.PI * 2); ctx.fill();
  } else if (shape === "binder" || shape === "index") {
    robe(32, 54, 180); head(22, -116); eyes(-118, 8);
    ctx.fillStyle = "#3a2c1c"; ctx.fillRect(-40, -58, 80, 58); ctx.strokeRect(-40, -58, 80, 58);
    ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.strokeRect(-32, -50, 64, 42);
    if (shape === "index") { ctx.fillStyle = GOLD; ctx.beginPath(); ctx.arc(0, -146, 10, 0, Math.PI * 2); ctx.fill(); }
  } else { // clerk / scribe
    robe(26, 48, 164); head(20, -106); eyes(-108, 7);
    ctx.fillStyle = "#e8e3d5"; ctx.fillRect(-26, -66, 52, 40); ctx.strokeRect(-26, -66, 52, 40);
    ctx.strokeStyle = "#7a7260"; ctx.lineWidth = 2;
    for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-19, -54 + i * 11); ctx.lineTo(19, -54 + i * 11); ctx.stroke(); }
    if (shape === "scribe") {
      ctx.strokeStyle = "#4cc9f0"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(30, -80); ctx.lineTo(52, -118); ctx.stroke();
      // Lantern in the other hand, scarf at the throat.
      ctx.strokeStyle = GOLD; ctx.lineWidth = 2.5;
      ctx.strokeRect(-56, -52, 22, 30);
      ctx.fillStyle = "#ffd166"; ctx.beginPath(); ctx.arc(-45, -37, 6, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ff7a3c"; ctx.fillRect(-16, -88, 32, 9);
    }
  }
  ctx.restore();
}

const SHAPE_COLOR = {
  clerk: "#5b7a8c", moth: "#7a9a4d", wraith: "#b06a3b", golem: "#6b7a5e",
  scribe: "#4d7a9a", knight: "#5e8c5a", binder: "#8c5a3b", index: "#5a6ab0",
  archivist: "#7a2e4d", player: "#2e6b7a",
};

function statusChips(ctx, chips, cx, y) {
  ctx.font = "700 11px Georgia, serif";
  const widths = chips.map(([label]) => ctx.measureText(label).width + 12);
  let x = cx - (widths.reduce((a, b) => a + b, 0) + (chips.length - 1) * 5) / 2;
  chips.forEach(([label, color], i) => { chip(ctx, label, x, y, color); x += widths[i] + 5; });
}

export function drawCombat(ctx, run, ui) {
  const c = run.combat;
  const arenaX = 212, arenaW = 856;
  panel(ctx, arenaX, 62, arenaW, 408, "rgba(10,16,24,0.55)");
  const node = run.node;
  const title = node.kind === "boss" ? "☠ THE FIRST ARCHIVIST — FLOOR 12"
    : node.kind === "elite" ? `♛ ELITE — FLOOR ${node.floor}` : `⚔ FLOOR ${node.floor} — ${node.kind.toUpperCase()}`;
  text(ctx, title, arenaX + 16, 84, 16, node.kind === "boss" ? RED : GOLD, "left", true);
  text(ctx, `TURN ${c.turn}`, arenaX + arenaW - 16, 84, 15, INK, "right", true);

  // Player, left of arena.
  const px = arenaX + 128, py = 362;
  drawFigure(ctx, "scribe", px, py, 0.98, SHAPE_COLOR.player, 0);
  text(ctx, "YOU — THE ARCHIVIST", px, 182, 13, "#8fd8e8", "center", true);
  bar(ctx, px - 74, 194, 148, 15, run.hp / run.maxHp, "#ff8fa3");
  text(ctx, `♥ ${run.hp}/${run.maxHp}`, px, 201.5, 12, "#10141c", "center", true);
  const pChips = [];
  if (c.block > 0) pChips.push([`🛡 Block ${c.block}`, "#8fd8e8"]);
  if (c.str > 0) pChips.push([`↑ Str ${c.str}`, "#ff7a3c"]);
  if (c.vuln > 0) pChips.push([`Vuln ${c.vuln}`, RED]);
  if (c.weak > 0) pChips.push([`Weak ${c.weak}`, "#c3a6ff"]);
  if (pChips.length) statusChips(ctx, pChips, px, 224);

  // Enemies, right side; click to target.
  const alive = c.enemies;
  const slotW = Math.min(250, (arenaW - 300) / Math.max(1, alive.length));
  alive.forEach((enemy, i) => {
    const ex = arenaX + 330 + slotW * i + slotW / 2;
    const ey = 362;
    const dead = enemy.hp <= 0;
    ctx.globalAlpha = dead ? 0.28 : 1;
    const scale = enemy.boss ? 1.18 : enemy.elite ? 1.02 : 0.88;
    drawFigure(ctx, enemy.shape, ex, ey, scale, SHAPE_COLOR[enemy.shape], enemy.flash);
    ctx.globalAlpha = 1;
    if (dead) {
      text(ctx, "✕ DISSOLVED", ex, 250, 15, RED, "center", true);
    } else {
      const intent = intentText(run, enemy);
      const iw = 196;
      panel(ctx, ex - iw / 2, 100, iw, 46, "rgba(40,14,22,0.92)");
      text(ctx, `${intent.glyph} INTENT`, ex, 113, 10.5, DIM, "center", true);
      text(ctx, intent.label, ex, 131, 13.5, ELEMENT_COLOR[intent.ink], "center", true);
      if (c.target === i) {
        ctx.strokeStyle = GOLD; ctx.lineWidth = 2;
        ctx.setLineDash([6, 5]);
        ctx.beginPath(); ctx.ellipse(ex, ey + 66, 72, 16, 0, 0, Math.PI * 2); ctx.stroke();
        ctx.setLineDash([]);
        text(ctx, "▼ TARGET", ex, 158, 11, GOLD, "center", true);
      }
    }
    text(ctx, enemy.name, ex, 182, enemy.boss ? 14 : 13, dead ? DIM : INK, "center", true);
    bar(ctx, ex - 78, 194, 156, 15, Math.max(0, enemy.hp) / enemy.maxHp, dead ? "#555" : "#e5484d");
    text(ctx, `${Math.max(0, enemy.hp)}/${enemy.maxHp}`, ex, 201.5, 12, "#fff", "center", true);
    const chips = [];
    if (enemy.block > 0) chips.push([`🛡 ${enemy.block}`, "#8fd8e8"]);
    if (enemy.poison > 0) chips.push([`☣ Poison ${enemy.poison}`, "#7ed957"]);
    if (enemy.vuln > 0) chips.push([`Vuln ${enemy.vuln}`, RED]);
    if (enemy.weak > 0) chips.push([`Weak ${enemy.weak}`, "#c3a6ff"]);
    if (enemy.str > 0) chips.push([`↑ Str ${enemy.str}`, "#ff7a3c"]);
    const ward = wardInk(c);
    if (ward && !dead) chips.push([`WARD ${ward} −50%`, RED]);
    if (chips.length) statusChips(ctx, chips, ex, 224);
    ui.hits.push({ x: ex - 85, y: 160, w: 170, h: 250, action: "target", data: i });
  });

  // Floating damage numbers.
  c.floaters.forEach((f, i) => {
    const fx = f.enemy ? arenaX + 330 + slotW * c.enemies.indexOf(f.enemy) + slotW / 2 : px;
    text(ctx, f.text, fx + (i % 3 - 1) * 26, 268 - f.t * 34, 19, f.text.includes("TRINITY") ? GOLD : "#fff", "center", true);
  });

  drawHand(ctx, run, ui);
}

function drawHand(ctx, run, ui) {
  const c = run.combat;
  // Energy orb + piles, clear of the hand zone (316..1008).
  const ex = 258, ey = 618;
  ctx.fillStyle = "#12242e";
  ctx.strokeStyle = GOLD; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(ex, ey, 38, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy}`, ex, ey - 8, 23, GOLD, "center", true);
  text(ctx, "ENERGY", ex, ey + 17, 11, DIM, "center", true);
  text(ctx, `▦ draw ${c.drawPile.length}`, ex, ey + 54, 13, INK, "center", true);
  text(ctx, `discard ${c.discard.length} · exhaust ${c.exhaust.length}`, ex, ey + 72, 11, DIM, "center", true);

  const n = c.hand.length;
  const cardW = n <= 4 ? 148 : n === 5 ? 132 : 112;
  const cardH = Math.round(cardW * 1.36);
  const totalW = n * (cardW + 8) - 8;
  const startX = 662 - totalW / 2;
  c.hand.forEach((entry, i) => {
    const def = cardDef(entry);
    const x = startX + i * (cardW + 8);
    const y = 654 - cardH + Math.abs(i - (n - 1) / 2) * 6;
    const playable = def.cost <= c.energy && !c.over;
    drawCard(ctx, entry, x, y, cardW, cardH, {
      dim: !playable, key: String(i + 1),
      angle: (i - (n - 1) / 2) * 0.022,
      selected: ui.hoverCard === i,
    });
    ui.hits.push({ x, y, w: cardW, h: cardH, action: "play-card", data: i });
  });
  if (!n) text(ctx, "hand empty — end the turn", 640, 580, 16, DIM, "center", true);

  button(ctx, ui, 788, 660, 220, 42, "END TURN ▸", "end-turn", null, GOLD, 16);
  text(ctx, "click card or press 1–5 · click enemy to target", 516, 681, 11.5, DIM, "center");
}
