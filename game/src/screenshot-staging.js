// Screenshot states are real runs, not mock-ups: the autopilot descends
// with the same engine a player uses, then stops mid-turn so the frame
// shows a hand, intents, statuses, the read-you Ward and the combat log
// exactly as they stood. ?shot=cover|map|reward|boss&seed=N

import { newRun, floorOf } from "./run-state.js";
import { autopilotRun, autopilotCombatTurn } from "./autopilot.js";
import { playCard } from "./combat-engine.js";
import { cardDef } from "./cards-catalog.js";

/** Play two full turns, then one card of the next, and freeze mid-turn. */
function freezeMidCombat(run) {
  const c = run.combat;
  for (let i = 0; i < 2 && c && !c.over; i++) autopilotCombatTurn(run);
  if (!c || c.over) return run;
  c.floaters = []; // only the frozen turn's last action should float
  // One more card: prefer a draw card (hand stays at 5), else status/block.
  let idx = c.hand.findIndex((e) => {
    const d = cardDef(e);
    return d.cost <= c.energy && d.draw;
  });
  if (idx < 0) idx = c.hand.findIndex((e) => {
    const d = cardDef(e);
    return d.cost <= c.energy && (d.poison || d.vuln || d.block);
  });
  if (idx < 0) idx = c.hand.findIndex((e) => cardDef(e).cost <= c.energy);
  if (idx >= 0) {
    const alive = c.enemies.map((e, i) => [e, i]).filter(([e]) => e.hp > 0);
    c.target = alive.sort((a, b) => a[0].hp - b[0].hp)[0][1];
    playCard(run, idx, c.target);
  }
  return run;
}

export function stageShot(shot, seed) {
  const run = newRun(seed);
  if (shot === "cover") {
    autopilotRun(run, (r) =>
      r.screen === "combat" && r.node.kind === "elite" && floorOf(r) >= 5);
    return freezeMidCombat(run);
  }
  if (shot === "boss") {
    autopilotRun(run, (r) => r.screen === "combat" && r.node.kind === "boss");
    return freezeMidCombat(run);
  }
  if (shot === "map") {
    autopilotRun(run, (r) => r.screen === "map" && floorOf(r) >= 6);
    return run;
  }
  if (shot === "reward") {
    autopilotRun(run, (r) =>
      r.screen === "reward" && r.reward.cards.length === 3 && floorOf(r) >= 4);
    return run;
  }
  return run;
}
