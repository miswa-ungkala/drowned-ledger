// Boot, input and the frame loop. One canvas, mouse + keyboard, tiny
// WebAudio blips (M mutes). ?seed=N replays a descent; ?shot=cover|map|
// reward|boss&seed=N stages a real autopiloted run for screenshots.

import { newRun, enterNode, settleCombat, takeRewardCard, buyShopCard, buyShopRelic, buyShopPotion, removeCardAtShop, leaveRoom, restHeal, restUpgrade, chooseEvent } from "./run-state.js";
import { playCard, endTurn, usePotion } from "./combat-engine.js";
import { reachableNodes } from "./run-map-generator.js";
import { stageShot } from "./screenshot-staging.js";
import { drawBackdrop, drawTopBar, drawLeftPanel, drawRightPanel, W, H } from "./render-panels.js";
import { drawCombat } from "./render-combat.js";
import { drawMap, drawReward, drawShop, drawRest, drawEvent, drawEnd, drawDeckOverlay, drawHelpOverlay } from "./render-rooms.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 7;
const shot = params.get("shot");

let run = shot ? stageShot(shot, seed) : newRun(seed);
run.frame = 0;
const ui = { hits: [], hover: null, hoverCard: -1, showDeck: false, showHelp: false, removeMode: false };
let muted = false;
let audio = null;

function blip(freq, dur = 0.09, type = "triangle", gain = 0.05) {
  if (muted) return;
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const osc = audio.createOscillator();
    const amp = audio.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    amp.gain.setValueAtTime(gain, audio.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + dur);
    osc.connect(amp).connect(audio.destination);
    osc.start();
    osc.stop(audio.currentTime + dur);
  } catch { /* sound is decoration; never break the game for it */ }
}

function afterAction() {
  if (run.screen === "combat" && run.combat?.over) {
    blip(run.combat.over === "win" ? 660 : 140, 0.25, "sawtooth", 0.04);
    settleCombat(run);
  }
  status.textContent = `${run.screen}, floor ${run.node ? run.node.floor : 0}, HP ${run.hp}/${run.maxHp}`;
}

function dispatch(action, data) {
  if (action === "toggle-deck") { ui.showDeck = !ui.showDeck; return; }
  if (action === "toggle-remove") { ui.removeMode = true; ui.showDeck = true; return; }
  if (action === "remove-card") {
    if (removeCardAtShop(run, data)) blip(220, 0.15, "sawtooth");
    ui.removeMode = false; ui.showDeck = false;
    return;
  }
  if (ui.showDeck || ui.showHelp) return;
  switch (action) {
    case "enter-node": if (enterNode(run, data)) { run.message = ""; blip(392); } break;
    case "play-card":
      if (playCard(run, data, run.combat.target)) blip(520 + data * 40);
      break;
    case "target": run.combat.target = data; blip(330, 0.05); break;
    case "end-turn": endTurn(run); blip(262, 0.14); break;
    case "potion": if (run.screen === "combat" && usePotion(run, data)) blip(784, 0.12); break;
    case "take-reward": takeRewardCard(run, data); blip(587); break;
    case "buy-card": if (buyShopCard(run, data)) blip(880, 0.08, "square", 0.03); break;
    case "buy-relic": if (buyShopRelic(run)) blip(988, 0.15); break;
    case "buy-potion": if (buyShopPotion(run)) blip(740, 0.1); break;
    case "leave-room": leaveRoom(run); blip(440); break;
    case "rest-heal": restHeal(run); blip(523, 0.18); break;
    case "rest-upgrade": if (restUpgrade(run, data)) blip(659, 0.18); break;
    case "event-choice": chooseEvent(run, data); blip(494, 0.14); break;
    case "restart": run = newRun(seed + run.stats.turns + 1); run.frame = 0; blip(392, 0.2); break;
  }
  afterAction();
}

function canvasPos(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (W / rect.width),
    y: (event.clientY - rect.top) * (H / rect.height),
  };
}

canvas.addEventListener("pointermove", (event) => {
  ui.hover = canvasPos(event);
  const hit = [...ui.hits].reverse().find((h) => h.action === "play-card" &&
    ui.hover.x >= h.x && ui.hover.x <= h.x + h.w && ui.hover.y >= h.y && ui.hover.y <= h.y + h.h);
  ui.hoverCard = hit ? hit.data : -1;
  canvas.style.cursor = ui.hits.some((h) =>
    ui.hover.x >= h.x && ui.hover.x <= h.x + h.w && ui.hover.y >= h.y && ui.hover.y <= h.y + h.h)
    ? "pointer" : "default";
});

canvas.addEventListener("pointerdown", (event) => {
  const pos = canvasPos(event);
  const hit = [...ui.hits].reverse().find((h) =>
    pos.x >= h.x && pos.x <= h.x + h.w && pos.y >= h.y && pos.y <= h.y + h.h);
  if (hit) dispatch(hit.action, hit.data);
  else if (ui.showDeck || ui.showHelp) { ui.showDeck = false; ui.showHelp = false; ui.removeMode = false; }
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (key === "escape") { ui.showDeck = false; ui.showHelp = false; ui.removeMode = false; return; }
  if (key === "d") { ui.showDeck = !ui.showDeck; return; }
  if (key === "h") { ui.showHelp = !ui.showHelp; return; }
  if (key === "m") { muted = !muted; return; }
  if (key === "r" && (run.screen === "win" || run.screen === "lose")) { dispatch("restart"); return; }
  if (ui.showDeck || ui.showHelp) return;
  const num = Number(key);
  if (num >= 1 && num <= 9) {
    if (run.screen === "combat") dispatch("play-card", num - 1);
    else if (run.screen === "map") {
      const node = reachableNodes(run)[num - 1];
      if (node) dispatch("enter-node", node);
    } else if (run.screen === "reward") dispatch("take-reward", num - 1);
    else if (run.screen === "event") dispatch("event-choice", num - 1);
  }
  if ((key === "e" || key === " ") && run.screen === "combat") {
    event.preventDefault();
    dispatch("end-turn");
  }
});

function resize() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.width = W;
  canvas.height = H;
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener("resize", resize);
resize();

function frame() {
  run.frame++;
  if (run.combat) {
    for (const f of run.combat.floaters) f.t += 0.016;
    run.combat.floaters = run.combat.floaters.filter((f) => f.t < 1.6);
    for (const e of run.combat.enemies) e.flash = Math.max(0, e.flash - 0.05);
  }
  ui.hits = [];
  drawBackdrop(ctx, run);
  drawTopBar(ctx, run, ui);
  drawLeftPanel(ctx, run, ui);
  drawRightPanel(ctx, run, ui);
  if (run.screen === "combat") drawCombat(ctx, run, ui);
  else if (run.screen === "map") drawMap(ctx, run, ui);
  else if (run.screen === "reward") drawReward(ctx, run, ui);
  else if (run.screen === "shop") drawShop(ctx, run, ui);
  else if (run.screen === "rest") drawRest(ctx, run, ui);
  else if (run.screen === "event") drawEvent(ctx, run, ui);
  else drawEnd(ctx, run, ui);
  if (ui.showDeck) drawDeckOverlay(ctx, run, ui, ui.removeMode);
  if (ui.showHelp) drawHelpOverlay(ctx);
  if (shot && run.frame === 3) window.__shotReady = true;
  requestAnimationFrame(frame);
}
afterAction();
requestAnimationFrame(frame);
